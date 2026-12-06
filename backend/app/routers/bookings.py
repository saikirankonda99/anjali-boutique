import json
import logging
import secrets
from datetime import datetime
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.auth import require_admin
from app.database import get_db
from app.rate_limit import limit_requests
from app.schemas import BOOKING_STATUSES, BookingCreate, BookingUpdate, PaymentUpdate

router = APIRouter(tags=["bookings"])
logger = logging.getLogger(__name__)

BOOKING_COLUMNS = """
    id, booking_number, customer_name, phone, service, quantity, measurements,
    measure_at_shop, notes, needed_by, status, shop_notes, created_at, updated_at,
    amount, payment_status, payment_method, paid_at
"""


def _generate_booking_number() -> str:
    """Human-readable booking number like BK-2026-A4F2B6."""
    return f"BK-{datetime.now().year}-{secrets.token_hex(3).upper()}"


def _phone_digits(phone: str) -> str:
    """Last ten digits, so +91 98765 43210 and 9876543210 count as the same number."""
    return "".join(ch for ch in phone if ch.isdigit())[-10:]


@router.post("/bookings", status_code=status.HTTP_201_CREATED)
def create_booking(payload: BookingCreate, request: Request, db: Session = Depends(get_db)):
    """Take a tailoring booking from the website. No account is needed."""
    # Generous enough for several customers sharing the shop's Wi-Fi.
    limit_requests(request, "create-booking", max_requests=20, per_seconds=600)

    if payload.website:
        # A bot filled in the hidden field. Answer as if it worked, save nothing.
        logger.info("Dropped a booking that filled in the hidden field")
        return {
            "message": "Booking received",
            "booking": {
                "id": None,
                "booking_number": _generate_booking_number(),
                "service": payload.service,
                "status": "new",
                "created_at": datetime.now().isoformat(),
            },
        }

    # The booking number is random; on the rare clash, try a new one.
    for _ in range(5):
        booking_number = _generate_booking_number()
        try:
            row = db.execute(
                text(
                    """
                    INSERT INTO service_bookings (
                        booking_number, customer_name, phone, service, quantity,
                        measurements, measure_at_shop, notes, needed_by
                    ) VALUES (
                        :booking_number, :customer_name, :phone, :service, :quantity,
                        CAST(:measurements AS jsonb), :measure_at_shop, :notes, :needed_by
                    )
                    RETURNING id, booking_number, service, status, created_at
                    """
                ),
                {
                    "booking_number": booking_number,
                    "customer_name": payload.customer_name,
                    "phone": payload.phone,
                    "service": payload.service,
                    "quantity": payload.quantity,
                    "measurements": json.dumps(payload.measurements),
                    "measure_at_shop": payload.measure_at_shop,
                    "notes": payload.notes,
                    "needed_by": payload.needed_by,
                },
            ).mappings().first()
            db.commit()
            return {"message": "Booking received", "booking": dict(row)}
        except IntegrityError:
            db.rollback()
    raise HTTPException(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        detail="Could not save the booking. Please try again.",
    )


@router.get("/bookings/status")
def booking_status(
    request: Request,
    booking_number: str = Query(min_length=6, max_length=20),
    phone: str = Query(min_length=7, max_length=20),
    db: Session = Depends(get_db),
):
    """Let a customer check their own booking with its number and their phone."""
    limit_requests(request, "booking-status", max_requests=30, per_seconds=600)

    row = db.execute(
        text(
            """
            SELECT booking_number, phone, service, quantity, status, needed_by, created_at, updated_at
            FROM service_bookings
            WHERE upper(booking_number) = :booking_number
            """
        ),
        {"booking_number": booking_number.strip().upper()},
    ).mappings().first()

    # The same answer for a wrong number and a wrong phone, so neither can be guessed.
    digits = _phone_digits(phone)
    if row is None or len(digits) < 7 or _phone_digits(row["phone"]) != digits:
        raise HTTPException(
            status_code=404,
            detail="No booking matches that number and phone. Check both and try again.",
        )

    booking = dict(row)
    booking.pop("phone")
    return {"booking": booking}


@router.get("/admin/bookings")
def list_bookings(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    search: Optional[str] = Query(default=None, alias="q", max_length=100),
    db: Session = Depends(get_db),
    _: dict = Depends(require_admin),
):
    """All bookings for the shop, newest first, with a count per status."""
    if status_filter is not None and status_filter not in BOOKING_STATUSES:
        raise HTTPException(status_code=400, detail="Unknown status")

    # Search matches a name, a booking number, or part of a phone number.
    term = (search or "").strip()
    escaped = term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    pattern = f"%{escaped}%" if term else None
    digits = "".join(ch for ch in term if ch.isdigit())
    digits_pattern = f"%{digits}%" if len(digits) >= 3 else None

    rows = db.execute(
        text(
            f"""
            SELECT {BOOKING_COLUMNS}
            FROM service_bookings
            WHERE (CAST(:status AS text) IS NULL OR status = :status)
              AND (
                    CAST(:search AS text) IS NULL
                 OR customer_name ILIKE :search
                 OR booking_number ILIKE :search
                 OR (CAST(:digits AS text) IS NOT NULL
                     AND regexp_replace(phone, '[^0-9]', '', 'g') LIKE :digits)
              )
            ORDER BY created_at DESC
            LIMIT 500
            """
        ),
        {"status": status_filter, "search": pattern, "digits": digits_pattern},
    ).mappings()
    bookings = [dict(row) for row in rows]

    counts = {name: 0 for name in BOOKING_STATUSES}
    for row in db.execute(
        text("SELECT status, COUNT(*) AS total FROM service_bookings GROUP BY status")
    ).mappings():
        counts[row["status"]] = row["total"]

    return {"count": len(bookings), "counts": counts, "bookings": bookings}


@router.patch("/admin/bookings/{booking_id}")
def update_booking(
    booking_id: UUID,
    payload: BookingUpdate,
    db: Session = Depends(get_db),
    _: dict = Depends(require_admin),
):
    """Change a booking's status, the shop's own note on it, or the amount charged."""
    changes = payload.model_dump(exclude_unset=True)
    if not changes:
        raise HTTPException(status_code=400, detail="Nothing to update")
    if "status" in changes and changes["status"] is None:
        raise HTTPException(status_code=400, detail="Status cannot be empty")
    if "shop_notes" in changes:
        changes["shop_notes"] = (changes["shop_notes"] or "").strip() or None
    if "amount" in changes and changes["amount"] is None:
        paid = db.execute(
            text("SELECT payment_status FROM service_bookings WHERE id = :id"),
            {"id": str(booking_id)},
        ).scalar_one_or_none()
        if paid == "paid":
            raise HTTPException(
                status_code=400,
                detail="This booking is marked paid. Mark it not paid before clearing the amount.",
            )

    # Column names come from the fixed BookingUpdate fields, never from user input.
    assignments = ", ".join(f"{column} = :{column}" for column in changes)
    row = db.execute(
        text(
            f"""
            UPDATE service_bookings
            SET {assignments}, updated_at = now()
            WHERE id = :id
            RETURNING {BOOKING_COLUMNS}
            """
        ),
        {**changes, "id": str(booking_id)},
    ).mappings().first()

    if row is None:
        db.rollback()
        raise HTTPException(status_code=404, detail="Booking not found")
    db.commit()
    return {"booking": dict(row)}


@router.patch("/admin/bookings/{booking_id}/payment")
def update_booking_payment(
    booking_id: UUID,
    payload: PaymentUpdate,
    db: Session = Depends(get_db),
    _: dict = Depends(require_admin),
):
    """Mark a booking as paid or not paid. The amount has to be filled in first."""
    current = db.execute(
        text("SELECT amount FROM service_bookings WHERE id = :id FOR UPDATE"),
        {"id": str(booking_id)},
    ).mappings().first()
    if current is None:
        db.rollback()
        raise HTTPException(status_code=404, detail="Booking not found")
    if payload.paid and current["amount"] is None:
        db.rollback()
        raise HTTPException(status_code=400, detail="Enter the amount for this booking first, then mark it paid.")

    row = db.execute(
        text(
            f"""
            UPDATE service_bookings
            SET payment_status = :status,
                payment_method = :method,
                paid_at = CASE
                    WHEN :paid THEN coalesce(paid_at, now())
                    ELSE NULL
                END,
                updated_at = now()
            WHERE id = :id
            RETURNING {BOOKING_COLUMNS}
            """
        ),
        {
            "status": "paid" if payload.paid else "unpaid",
            "method": payload.method if payload.paid else None,
            "paid": payload.paid,
            "id": str(booking_id),
        },
    ).mappings().first()
    db.commit()
    return {"booking": dict(row)}


@router.delete("/admin/bookings/{booking_id}")
def delete_booking(
    booking_id: UUID,
    db: Session = Depends(get_db),
    admin: dict = Depends(require_admin),
):
    """Remove a booking for good. Meant for test bookings, spam and mistakes."""
    row = db.execute(
        text("DELETE FROM service_bookings WHERE id = :id RETURNING booking_number"),
        {"id": str(booking_id)},
    ).mappings().first()
    if row is None:
        db.rollback()
        raise HTTPException(status_code=404, detail="Booking not found")
    db.commit()
    logger.info("Booking %s deleted by %s", row["booking_number"], admin["email"])
    return {"message": "Booking deleted", "booking_number": row["booking_number"]}
