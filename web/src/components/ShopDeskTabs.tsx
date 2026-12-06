import Link from "next/link";

// The pages the shop works from, shown at the top of each.
export default function ShopDeskTabs({ current }: { current: "bookings" | "orders" | "products" | "payments" }) {
  const tab = (active: boolean) =>
    `flex-1 border-b-[3px] px-1 py-3 text-center text-[0.95rem] font-semibold leading-tight sm:flex-none sm:px-6 sm:text-base ${
      active ? "border-arakku text-arakku" : "border-transparent text-muted hover:text-ink"
    }`;

  return (
    <nav aria-label="Shop desk" className="mb-8 flex border-b border-thread">
      <Link href="/admin/bookings" aria-current={current === "bookings" ? "page" : undefined} className={tab(current === "bookings")}>
        <span className="sm:hidden">Bookings</span>
        <span className="hidden sm:inline">Tailoring bookings</span>
      </Link>
      <Link href="/admin/orders" aria-current={current === "orders" ? "page" : undefined} className={tab(current === "orders")}>
        <span className="sm:hidden">Orders</span>
        <span className="hidden sm:inline">Product orders</span>
      </Link>
      <Link href="/admin/products" aria-current={current === "products" ? "page" : undefined} className={tab(current === "products")}>
        Products
      </Link>
      <Link href="/admin/payments" aria-current={current === "payments" ? "page" : undefined} className={tab(current === "payments")}>
        Payments
      </Link>
    </nav>
  );
}
