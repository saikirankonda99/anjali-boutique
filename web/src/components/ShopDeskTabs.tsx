import Link from "next/link";

// The two lists the shop works from, shown at the top of each.
export default function ShopDeskTabs({ current }: { current: "bookings" | "orders" }) {
  const tab = (active: boolean) =>
    `flex-1 border-b-[3px] px-2 py-3 text-center font-semibold sm:flex-none sm:px-6 ${
      active ? "border-arakku text-arakku" : "border-transparent text-muted hover:text-ink"
    }`;

  return (
    <nav aria-label="Shop desk" className="mb-8 flex border-b border-thread">
      <Link href="/admin/bookings" aria-current={current === "bookings" ? "page" : undefined} className={tab(current === "bookings")}>
        Tailoring bookings
      </Link>
      <Link href="/admin/orders" aria-current={current === "orders" ? "page" : undefined} className={tab(current === "orders")}>
        Product orders
      </Link>
    </nav>
  );
}
