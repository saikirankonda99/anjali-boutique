from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.auth import require_admin
from app.database import get_db

router = APIRouter(prefix="/admin/payments", tags=["admin-payments"])

# The shop keeps its books in Indian time, whatever clock the server runs on.
SHOP_TIMEZONE = "Asia/Kolkata"

# Every payment the shop has marked as received, from orders and from bookings.
RECEIVED = """
    SELECT 'order' AS kind, o.id, o.order_number AS number,
           coalesce(nullif(o.shipping_address->>'full_name', ''), u.name) AS customer_name,
           o.total_amount AS amount, o.payment_method AS method, o.paid_at
    FROM orders o
    LEFT JOIN users u ON u.id = o.user_id
    WHERE o.payment_status = 'paid' AND o.paid_at IS NOT NULL
    UNION ALL
    SELECT 'booking' AS kind, b.id, b.booking_number AS number,
           b.customer_name, b.amount, b.payment_method AS method, b.paid_at
    FROM service_bookings b
    WHERE b.payment_status = 'paid' AND b.paid_at IS NOT NULL AND b.amount IS NOT NULL
"""


@router.get("")
def payments_overview(
    db: Session = Depends(get_db),
    _: dict = Depends(require_admin),
):
    """Money received today and this month, money still to collect, and recent payments."""
    totals = db.execute(
        text(
            f"""
            WITH received AS ({RECEIVED}),
            clock AS (SELECT (now() AT TIME ZONE :tz) AS shop_now)
            SELECT
                coalesce(sum(amount) FILTER (
                    WHERE (paid_at AT TIME ZONE :tz)::date = (SELECT shop_now::date FROM clock)
                ), 0) AS today,
                count(*) FILTER (
                    WHERE (paid_at AT TIME ZONE :tz)::date = (SELECT shop_now::date FROM clock)
                ) AS today_count,
                coalesce(sum(amount) FILTER (
                    WHERE date_trunc('month', paid_at AT TIME ZONE :tz)
                        = (SELECT date_trunc('month', shop_now) FROM clock)
                ), 0) AS month,
                count(*) FILTER (
                    WHERE date_trunc('month', paid_at AT TIME ZONE :tz)
                        = (SELECT date_trunc('month', shop_now) FROM clock)
                ) AS month_count
            FROM received
            """
        ),
        {"tz": SHOP_TIMEZONE},
    ).mappings().first()

    by_method = db.execute(
        text(
            f"""
            WITH received AS ({RECEIVED})
            SELECT method, coalesce(sum(amount), 0) AS total, count(*) AS payments
            FROM received
            WHERE date_trunc('month', paid_at AT TIME ZONE :tz)
                = date_trunc('month', now() AT TIME ZONE :tz)
            GROUP BY method
            ORDER BY total DESC
            """
        ),
        {"tz": SHOP_TIMEZONE},
    ).mappings()

    to_collect = db.execute(
        text(
            """
            SELECT
                (SELECT coalesce(sum(total_amount), 0) FROM orders
                  WHERE payment_status = 'unpaid' AND status <> 'cancelled') AS orders_total,
                (SELECT count(*) FROM orders
                  WHERE payment_status = 'unpaid' AND status <> 'cancelled') AS orders_count,
                (SELECT coalesce(sum(amount), 0) FROM service_bookings
                  WHERE payment_status = 'unpaid' AND status <> 'cancelled' AND amount IS NOT NULL) AS bookings_total,
                (SELECT count(*) FROM service_bookings
                  WHERE payment_status = 'unpaid' AND status <> 'cancelled' AND amount IS NOT NULL) AS bookings_count
            """
        )
    ).mappings().first()

    recent = db.execute(
        text(f"WITH received AS ({RECEIVED}) SELECT * FROM received ORDER BY paid_at DESC LIMIT 200")
    ).mappings()

    return {
        "today": {"total": totals["today"], "payments": totals["today_count"]},
        "month": {"total": totals["month"], "payments": totals["month_count"]},
        "by_method": [dict(row) for row in by_method],
        "to_collect": {
            "total": to_collect["orders_total"] + to_collect["bookings_total"],
            "orders": to_collect["orders_count"],
            "bookings": to_collect["bookings_count"],
        },
        "recent": [dict(row) for row in recent],
    }
