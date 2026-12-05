import logging
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.auth import require_admin
from app.database import get_db
from app.schemas import ORDER_STATUSES, OrderStatusUpdate

router = APIRouter(prefix="/admin/orders", tags=["admin-orders"])
logger = logging.getLogger(__name__)

ORDER_SELECT = """
    SELECT o.id, o.order_number, o.total_amount, o.status, o.created_at,
           o.shipping_address, u.name AS customer_name, u.email AS customer_email
    FROM orders o
    LEFT JOIN users u ON u.id = o.user_id
"""


def _attach_items(db: Session, orders: list[dict]) -> None:
    """Add each order's items to it, with one query for all the orders."""
    for order in orders:
        order["items"] = []
    if not orders:
        return
    by_id = {str(order["id"]): order for order in orders}
    rows = db.execute(
        text(
            """
            SELECT oi.id, oi.order_id, oi.quantity, oi.price_at_purchase, oi.size, oi.color,
                   p.name, p.sku
            FROM order_items oi
            LEFT JOIN products p ON p.id = oi.product_id
            WHERE oi.order_id = ANY(CAST(:ids AS uuid[]))
            ORDER BY p.name
            """
        ),
        {"ids": list(by_id.keys())},
    ).mappings()
    for row in rows:
        item = dict(row)
        by_id[str(item.pop("order_id"))]["items"].append(item)


@router.get("")
def list_orders(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    search: Optional[str] = Query(default=None, alias="q", max_length=100),
    db: Session = Depends(get_db),
    _: dict = Depends(require_admin),
):
    """All product orders for the shop, newest first, with a count per status."""
    if status_filter is not None and status_filter not in ORDER_STATUSES:
        raise HTTPException(status_code=400, detail="Unknown status")

    # Search matches an order number, a customer name, or part of a phone number.
    term = (search or "").strip()
    escaped = term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    pattern = f"%{escaped}%" if term else None
    digits = "".join(ch for ch in term if ch.isdigit())
    digits_pattern = f"%{digits}%" if len(digits) >= 3 else None

    rows = db.execute(
        text(
            f"""
            {ORDER_SELECT}
            WHERE (CAST(:status AS text) IS NULL OR o.status = :status)
              AND (
                    CAST(:search AS text) IS NULL
                 OR o.order_number ILIKE :search
                 OR u.name ILIKE :search
                 OR o.shipping_address->>'full_name' ILIKE :search
                 OR (CAST(:digits AS text) IS NOT NULL
                     AND regexp_replace(coalesce(o.shipping_address->>'phone', ''), '[^0-9]', '', 'g')
                         LIKE :digits)
              )
            ORDER BY o.created_at DESC
            LIMIT 500
            """
        ),
        {"status": status_filter, "search": pattern, "digits": digits_pattern},
    ).mappings()
    orders = [dict(row) for row in rows]
    _attach_items(db, orders)

    counts = {name: 0 for name in ORDER_STATUSES}
    for row in db.execute(text("SELECT status, COUNT(*) AS total FROM orders GROUP BY status")).mappings():
        if row["status"] in counts:
            counts[row["status"]] = row["total"]

    return {"count": len(orders), "counts": counts, "orders": orders}


@router.patch("/{order_id}")
def update_order_status(
    order_id: UUID,
    payload: OrderStatusUpdate,
    db: Session = Depends(get_db),
    admin: dict = Depends(require_admin),
):
    """Move an order to a new status. Cancelling puts its items back in stock."""
    try:
        # Lock the order so two people changing it at once cannot both restock it.
        current = db.execute(
            text("SELECT id, order_number, status FROM orders WHERE id = :id FOR UPDATE"),
            {"id": str(order_id)},
        ).mappings().first()
        if current is None:
            raise HTTPException(status_code=404, detail="Order not found")
        if current["status"] == "cancelled" and payload.status != "cancelled":
            raise HTTPException(
                status_code=400,
                detail="A cancelled order cannot be reopened. Its items are already back in stock.",
            )

        if payload.status == "cancelled" and current["status"] != "cancelled":
            items = db.execute(
                text(
                    """
                    SELECT product_id, SUM(quantity) AS quantity
                    FROM order_items
                    WHERE order_id = :id AND product_id IS NOT NULL
                    GROUP BY product_id
                    """
                ),
                {"id": str(order_id)},
            ).mappings().all()
            for item in items:
                new_stock = db.execute(
                    text(
                        """
                        UPDATE products SET stock_quantity = stock_quantity + :qty
                        WHERE id = :pid
                        RETURNING stock_quantity
                        """
                    ),
                    {"qty": item["quantity"], "pid": item["product_id"]},
                ).scalar_one_or_none()
                if new_stock is None:
                    continue
                db.execute(
                    text(
                        """
                        INSERT INTO inventory_logs
                            (product_id, change_type, quantity_change, new_quantity, notes, created_by)
                        VALUES (:pid, 'cancellation', :delta, :new_qty, :notes, :uid)
                        """
                    ),
                    {
                        "pid": item["product_id"],
                        "delta": item["quantity"],
                        "new_qty": new_stock,
                        "notes": f"Order {current['order_number']} cancelled",
                        "uid": admin["id"],
                    },
                )

        db.execute(
            text("UPDATE orders SET status = :status WHERE id = :id"),
            {"status": payload.status, "id": str(order_id)},
        )
        db.commit()
    except HTTPException:
        db.rollback()
        raise
    except Exception:
        db.rollback()
        logger.exception("Could not update order %s", order_id)
        raise HTTPException(status_code=500, detail="The order could not be updated. Try again.")

    row = db.execute(text(f"{ORDER_SELECT} WHERE o.id = :id"), {"id": str(order_id)}).mappings().first()
    order = dict(row)
    _attach_items(db, [order])
    return {"order": order}
