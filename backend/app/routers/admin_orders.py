import json
import logging
import secrets
from datetime import datetime
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.auth import require_admin
from app.database import get_db
from app.schemas import ORDER_STATUSES, OrderStatusUpdate, PaymentUpdate, ShopOrderCreate

router = APIRouter(prefix="/admin/orders", tags=["admin-orders"])
logger = logging.getLogger(__name__)

ORDER_SELECT = """
    SELECT o.id, o.order_number, o.total_amount, o.status, o.created_at,
           o.shipping_address, o.payment_status, o.payment_method, o.paid_at, o.source,
           u.name AS customer_name, u.email AS customer_email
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



def _one_order(db: Session, order_id) -> dict:
    row = db.execute(text(f"{ORDER_SELECT} WHERE o.id = :id"), {"id": str(order_id)}).mappings().first()
    order = dict(row)
    _attach_items(db, [order])
    return order


@router.post("", status_code=status.HTTP_201_CREATED)
def create_shop_order(
    payload: ShopOrderCreate,
    db: Session = Depends(get_db),
    admin: dict = Depends(require_admin),
):
    """Enter an order the shop took by phone, on WhatsApp or over the counter."""
    # The same product chosen twice with the same size and colour is one line.
    wanted: dict[tuple, int] = {}
    for item in payload.items:
        key = (str(item.product_id), item.size, item.color)
        wanted[key] = wanted.get(key, 0) + item.quantity
    per_product: dict[str, int] = {}
    for (product_id, _size, _color), quantity in wanted.items():
        per_product[product_id] = per_product.get(product_id, 0) + quantity

    try:
        products = {
            str(row["id"]): row
            for row in db.execute(
                text(
                    """
                    SELECT id, name, price, discount_price, stock_quantity
                    FROM products
                    WHERE id = ANY(CAST(:ids AS uuid[]))
                    ORDER BY id
                    FOR UPDATE
                    """
                ),
                {"ids": list(per_product.keys())},
            ).mappings()
        }
        for product_id, quantity in per_product.items():
            product = products.get(product_id)
            if product is None:
                raise HTTPException(status_code=400, detail="One of the products no longer exists. Reload the page.")
            if product["stock_quantity"] < quantity:
                raise HTTPException(
                    status_code=400,
                    detail=(
                        f"Not enough stock for '{product['name']}': "
                        f"{quantity} wanted, {product['stock_quantity']} in stock."
                    ),
                )

        total = 0.0
        lines = []
        for (product_id, size, color), quantity in wanted.items():
            product = products[product_id]
            unit_price = float(product["discount_price"] or product["price"])
            total += unit_price * quantity
            lines.append((product_id, quantity, unit_price, size, color))

        address = {
            "full_name": payload.customer_name,
            "phone": payload.phone or "",
            "address_line1": payload.address or "",
        }
        order_number = f"ORD-{datetime.now().year}-{secrets.token_hex(3).upper()}"
        order_id = db.execute(
            text(
                """
                INSERT INTO orders
                    (user_id, order_number, total_amount, status, shipping_address, source,
                     payment_status, payment_method, paid_at)
                VALUES
                    (NULL, :ono, :total, :status, CAST(:addr AS JSONB), 'shop',
                     :pstatus, :pmethod, CASE WHEN :paid THEN now() ELSE NULL END)
                RETURNING id
                """
            ),
            {
                "ono": order_number,
                "total": total,
                "status": "delivered" if payload.handed_over else "confirmed",
                "addr": json.dumps(address),
                "pstatus": "paid" if payload.paid else "unpaid",
                "pmethod": payload.method if payload.paid else None,
                "paid": payload.paid,
            },
        ).scalar_one()

        for product_id, quantity, unit_price, size, color in lines:
            db.execute(
                text(
                    """
                    INSERT INTO order_items (order_id, product_id, quantity, price_at_purchase, size, color)
                    VALUES (:oid, :pid, :q, :price, :size, :color)
                    """
                ),
                {"oid": order_id, "pid": product_id, "q": quantity, "price": unit_price, "size": size, "color": color},
            )
        for product_id, quantity in per_product.items():
            new_stock = db.execute(
                text(
                    """
                    UPDATE products SET stock_quantity = stock_quantity - :q
                    WHERE id = :pid
                    RETURNING stock_quantity
                    """
                ),
                {"q": quantity, "pid": product_id},
            ).scalar_one()
            db.execute(
                text(
                    """
                    INSERT INTO inventory_logs
                        (product_id, change_type, quantity_change, new_quantity, notes, created_by)
                    VALUES (:pid, 'sale', :delta, :new_qty, :notes, :uid)
                    """
                ),
                {
                    "pid": product_id,
                    "delta": -quantity,
                    "new_qty": new_stock,
                    "notes": f"Order {order_number} (entered by the shop)",
                    "uid": admin["id"],
                },
            )
        db.commit()
    except HTTPException:
        db.rollback()
        raise
    except Exception:
        db.rollback()
        logger.exception("Could not save a shop order")
        raise HTTPException(status_code=500, detail="The order could not be saved. Try again.")

    return {"order": _one_order(db, order_id)}


@router.patch("/{order_id}/payment")
def update_order_payment(
    order_id: UUID,
    payload: PaymentUpdate,
    db: Session = Depends(get_db),
    _: dict = Depends(require_admin),
):
    """Mark an order as paid or not paid."""
    updated = db.execute(
        text(
            """
            UPDATE orders
            SET payment_status = :status,
                payment_method = :method,
                paid_at = CASE WHEN :paid THEN coalesce(paid_at, now()) ELSE NULL END
            WHERE id = :id
            RETURNING id
            """
        ),
        {
            "status": "paid" if payload.paid else "unpaid",
            "method": payload.method if payload.paid else None,
            "paid": payload.paid,
            "id": str(order_id),
        },
    ).first()
    if updated is None:
        db.rollback()
        raise HTTPException(status_code=404, detail="Order not found")
    db.commit()
    return {"order": _one_order(db, order_id)}


@router.delete("/{order_id}")
def delete_order(
    order_id: UUID,
    db: Session = Depends(get_db),
    admin: dict = Depends(require_admin),
):
    """Remove an order for good. Only a cancelled order, so stock is already back."""
    current = db.execute(
        text("SELECT order_number, status FROM orders WHERE id = :id FOR UPDATE"),
        {"id": str(order_id)},
    ).mappings().first()
    if current is None:
        db.rollback()
        raise HTTPException(status_code=404, detail="Order not found")
    if current["status"] != "cancelled":
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail="Cancel this order first. Cancelling puts its items back in stock; then it can be deleted.",
        )
    # order_items go with the order (ON DELETE CASCADE).
    db.execute(text("DELETE FROM orders WHERE id = :id"), {"id": str(order_id)})
    db.commit()
    logger.info("Order %s deleted by %s", current["order_number"], admin["email"])
    return {"message": "Order deleted", "order_number": current["order_number"]}
