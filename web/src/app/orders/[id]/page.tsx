"use client";

import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Check } from "lucide-react";
import { formatINR } from "@/lib/format";

interface OrderItem {
  id?: string;
  name?: string;
  quantity: number;
  price_at_purchase?: number;
  size?: string | null;
  color?: string | null;
  sku?: string;
  images?: string[] | null;
}

interface ShippingAddress {
  full_name?: string;
  phone?: string;
  address_line1?: string;
  address_line2?: string | null;
  city?: string;
  state?: string;
  pincode?: string;
  country?: string;
}

interface OrderObj {
  id: string;
  order_number: string;
  status: string;
  total_amount: number;
  created_at: string;
  shipping_address?: ShippingAddress;
}

interface OrderResponse {
  order: OrderObj;
  items: OrderItem[];
}

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();

  const { data, isLoading, error } = useQuery({
    queryKey: ["order", id],
    queryFn: () => api.get<OrderResponse>(`/orders/${id}`).then((r) => r.data),
  });

  if (isLoading) {
    return <div className="py-20 text-center text-muted">Loading your order</div>;
  }

  if (error || !data?.order) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="font-display text-3xl">We could not find this order</h1>
        <p className="mt-2 text-muted">Log in with the account that placed it, then open this page again.</p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/login" className="btn btn-primary">Log in</Link>
          <Link href="/products" className="btn btn-outline">Back to the collection</Link>
        </div>
      </div>
    );
  }

  const order = data.order;
  const items = data.items ?? [];
  const shipping = order.shipping_address ?? {};
  const placedOn = order.created_at
    ? new Date(order.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })
    : "";

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="rounded-md bg-leaf p-6 text-cotton sm:p-8">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-cotton text-leaf">
          <Check size={24} strokeWidth={3} />
        </span>
        <h1 className="mt-4 font-display text-3xl sm:text-4xl">Order placed</h1>
        <p className="mt-2 text-cotton/90">Thank you for shopping with Anjali Boutique.</p>
        <dl className="mt-5 grid gap-4 border-t border-cotton/25 pt-5 sm:grid-cols-3">
          <div>
            <dt className="text-sm text-cotton/75">Order number</dt>
            <dd className="font-semibold">{order.order_number}</dd>
          </div>
          {placedOn && (
            <div>
              <dt className="text-sm text-cotton/75">Placed on</dt>
              <dd className="font-semibold">{placedOn}</dd>
            </div>
          )}
          <div>
            <dt className="text-sm text-cotton/75">Status</dt>
            <dd className="font-semibold capitalize">{order.status}</dd>
          </div>
        </dl>
      </div>

      {items.length > 0 && (
        <section className="panel mt-6 p-5 sm:p-6">
          <h2 className="text-lg font-semibold">Items</h2>
          <ul className="mt-2">
            {items.map((item, idx) => {
              const price = Number(item.price_at_purchase ?? 0);
              const lineTotal = price * item.quantity;
              return (
                <li key={item.id ?? idx} className="flex justify-between gap-4 border-b border-thread py-3">
                  <div className="min-w-0">
                    <p className="font-medium">{item.name ?? "Product"}</p>
                    <p className="mt-0.5 text-sm text-muted">
                      {[item.size && `Size ${item.size}`, item.color, `Qty ${item.quantity}`, `${formatINR(price)} each`]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                  </div>
                  <p className="whitespace-nowrap font-semibold">{formatINR(lineTotal)}</p>
                </li>
              );
            })}
          </ul>
          <div className="flex justify-between pt-4 text-lg font-semibold">
            <span>Total, to pay on delivery</span>
            <span>{formatINR(order.total_amount)}</span>
          </div>
        </section>
      )}

      <section className="panel mt-6 p-5 sm:p-6">
        <h2 className="text-lg font-semibold">Delivering to</h2>
        <address className="mt-2 not-italic leading-relaxed text-muted">
          <span className="block font-medium text-ink">{shipping.full_name ?? ""}</span>
          {shipping.phone && <span className="block">{shipping.phone}</span>}
          <span className="block">
            {shipping.address_line1 ?? ""}
            {shipping.address_line2 ? `, ${shipping.address_line2}` : ""}
          </span>
          <span className="block">
            {[shipping.city, shipping.state].filter(Boolean).join(", ")}
            {shipping.pincode ? ` ${shipping.pincode}` : ""}
          </span>
          {shipping.country && shipping.country !== "India" && <span className="block">{shipping.country}</span>}
        </address>
      </section>

      <p className="mt-6 text-sm text-muted">Keep your order number. You will need it if you contact the shop about this order.</p>

      <Link href="/products" className="btn btn-primary mt-6 w-full py-3.5">
        Keep shopping
      </Link>
    </div>
  );
}
