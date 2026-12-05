import json
import logging
import secrets
from datetime import datetime
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.auth import require_admin
from app.database import get_db
from app.schemas import BOOKING_STATUSES, BookingCreate, BookingUpdate

router = APIRouter(tags=["bookings"])
logger = logging.getLogger(__name__)

BOOKING_COLUMNS = """
    id, booking_number, customer_name, phone, service, quantity, measurements,
    measure_at_shop, notes, needed_by, status, shop_notes, created_at, updated_at
"""


def _generate_booking_number() -> str:
    """Human-readable booking number like BK-2026-A4F2B6."""
    return f"BK-{datetime.now().year}-{secrets.token_hex(3).upper()}"


@router.post("/bookings", status_code=status.HTTP_201_CREATED)
def create_booking(payload: BookingCreate, db: Session = Depends(get_db)):
    """Take a tailoring booking from the website. No account is needed."""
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


@router.get("/admin/bookings")
def list_bookings(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
    _: dict = Depends(require_admin),
):
    """All bookings for the shop, newest first, with a count per status."""
    if status_filter is not None and status_filter not in BOOKING_STATUSES:
        raise HTTPException(status_code=400, detail="Unknown status")

    rows = db.execute(
        text(
            f"""
            SELECT {BOOKING_COLUMNS}
            FROM service_bookings
            WHERE (CAST(:status AS text) IS NULL OR status = :status)
            ORDER BY created_at DESC
            LIMIT 500
            """
        ),
        {"status": status_filter},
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
    """Change a booking's status or the shop's own note on it."""
    changes = payload.model_dump(exclude_unset=True)
    if not changes:
        raise HTTPException(status_code=400, detail="Nothing to update")
    if "status" in changes and changes["status"] is None:
        raise HTTPException(status_code=400, detail="Status cannot be empty")
    if "shop_notes" in changes:
        changes["shop_notes"] = (changes["shop_notes"] or "").strip() or None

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
