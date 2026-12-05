"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useState } from "react";
import { MessageCircle, Phone } from "lucide-react";
import { apiErrorMessage, getAdminOrders, updateOrderStatus, type ShopOrder } from "@/lib/api";
import { formatINR, formatShortDate, whatsappLink } from "@/lib/format";
import { useAuthStore } from "@/lib/store";
import ShopDeskTabs from "@/components/ShopDeskTabs";

const ORDER_STATUSES = [
  { id: "pending", label: "New" },
  { id: "confirmed", label: "Confirmed" },
  { id: "shipped", label: "Sent out" },
  { id: "delivered", label: "Delivered" },
  { id: "cancelled", label: "Cancelled" },
] as const;

function orderStatusLabel(id: string): string {
  return ORDER_STATUSES.find((status) => status.id === id)?.label ?? id;
}

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-rani text-cotton",
  confirmed: "bg-indigo text-cotton",
  shipped: "bg-turmeric text-ink",
  delivered: "bg-leaf text-cotton",
  cancelled: "bg-thread text-muted",
};

// The message WhatsApp opens with. The shop can edit it before sending.
function orderMessage(order: ShopOrder, name: string): string {
  const intro = `Hello ${name}, this is Anjali Boutique.`;
  const about = `order ${order.order_number}`;
  switch (order.status) {
    case "confirmed":
      return `${intro} Your ${about} is confirmed.`;
    case "shipped":
      return `${intro} Your ${about} is on its way. Please keep ${formatINR(order.total_amount)} ready to pay on delivery.`;
    case "delivered":
      return `${intro} Your ${about} has been delivered. Thank you.`;
    default:
      return `${intro} This is about your ${about}.`;
  }
}

function OrderCard({ order }: { order: ShopOrder }) {
  const queryClient = useQueryClient();
  const [error, setError] = useState("");
  const [confirmingCancel, setConfirmingCancel] = useState(false);

  const mutation = useMutation({
    mutationFn: (status: string) => updateOrderStatus(order.id, status),
    onSuccess: () => {
      setError("");
      setConfirmingCancel(false);
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
      // Cancelling puts stock back, so product pages need fresh numbers.
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
    onError: (err: unknown) => setError(apiErrorMessage(err, "The change was not saved. Try again.")),
  });

  const address = order.shipping_address ?? {};
  const name = address.full_name || order.customer_name || "Customer";
  const phone = address.phone ?? "";
  const cancelled = order.status === "cancelled";

  const chooseStatus = (status: string) => {
    if (status === order.status) return;
    if (status === "cancelled") {
      setConfirmingCancel(true);
      return;
    }
    mutation.mutate(status);
  };

  return (
    <li className="panel p-5">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div>
          <p className="text-sm text-muted">
            {order.order_number}, ordered {formatShortDate(order.created_at)}
          </p>
          <h2 className="mt-0.5 text-xl font-semibold">{name}</h2>
        </div>
        <span className={`rounded-sm px-2.5 py-1 text-sm font-semibold ${STATUS_STYLES[order.status] ?? "bg-thread"}`}>
          {orderStatusLabel(order.status)}
        </span>
      </div>

      <ul className="mt-4 border-t border-thread">
        {order.items.map((item) => (
          <li key={item.id} className="flex justify-between gap-4 border-b border-thread py-3">
            <div className="min-w-0">
              <p className="font-medium">{item.name ?? "Product no longer listed"}</p>
              <p className="mt-0.5 text-sm text-muted">
                {[item.sku, item.size && `Size ${item.size}`, item.color, `Qty ${item.quantity}`]
                  .filter(Boolean)
                  .join(", ")}
              </p>
            </div>
            <p className="whitespace-nowrap font-semibold">
              {formatINR(Number(item.price_at_purchase) * item.quantity)}
            </p>
          </li>
        ))}
      </ul>
      <p className="flex justify-between pt-3 text-lg font-semibold">
        <span>{cancelled ? "Total" : "To collect on delivery"}</span>
        <span>{formatINR(order.total_amount)}</span>
      </p>

      <div className="mt-4 border-t border-thread pt-4">
        <h3 className="font-semibold">Deliver to</h3>
        <address className="mt-1 not-italic leading-relaxed">
          <span className="block">{name}</span>
          <span className="block">
            {address.address_line1 ?? ""}
            {address.address_line2 ? `, ${address.address_line2}` : ""}
          </span>
          <span className="block">
            {[address.city, address.state].filter(Boolean).join(", ")}
            {address.pincode ? ` ${address.pincode}` : ""}
          </span>
        </address>
        {phone && (
          <div className="mt-3 flex flex-wrap gap-2">
            <a href={`tel:${phone}`} className="btn btn-outline">
              <Phone size={18} /> Call {phone}
            </a>
            <a
              href={whatsappLink(phone, orderMessage(order, name))}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline"
            >
              <MessageCircle size={18} /> WhatsApp
            </a>
          </div>
        )}
      </div>

      <div className="mt-4 border-t border-thread pt-4 sm:max-w-xs">
        <label htmlFor={`status-${order.id}`} className="field-label">Status</label>
        {cancelled ? (
          <p className="text-muted">Cancelled. The items went back into stock.</p>
        ) : (
          <select
            id={`status-${order.id}`}
            value={order.status}
            disabled={mutation.isPending}
            onChange={(e) => chooseStatus(e.target.value)}
            className="field"
          >
            {ORDER_STATUSES.map((status) => (
              <option key={status.id} value={status.id}>
                {status.id === "cancelled" ? "Cancel this order" : status.label}
              </option>
            ))}
          </select>
        )}
      </div>

      {confirmingCancel && (
        <div role="alertdialog" aria-label="Cancel this order" className="mt-4 rounded-md border border-rani/40 bg-rani/5 p-4">
          <p className="font-semibold">Cancel order {order.order_number}?</p>
          <p className="mt-1 text-sm text-muted">
            The items go back into stock. A cancelled order cannot be reopened.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" disabled={mutation.isPending} onClick={() => mutation.mutate("cancelled")} className="btn bg-rani text-cotton hover:bg-arakku">
              {mutation.isPending ? "Cancelling" : "Cancel the order"}
            </button>
            <button type="button" onClick={() => setConfirmingCancel(false)} className="btn btn-outline">
              Keep the order
            </button>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-3 rounded-md border border-rani/40 bg-rani/5 px-4 py-3 text-sm font-medium text-rani">
          {error}
        </p>
      )}
    </li>
  );
}

export default function AdminOrdersPage() {
  const { user } = useAuthStore();
  const [mounted, setMounted] = useState(false);
  const [filter, setFilter] = useState("");
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    setMounted(true);
  }, []);

  // Search a moment after typing stops, not on every key press.
  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchText.trim()), 350);
    return () => clearTimeout(timer);
  }, [searchText]);

  const isAdmin = mounted && user?.role === "admin";

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-orders", filter, search],
    queryFn: () => getAdminOrders(filter || undefined, search || undefined),
    enabled: isAdmin,
    refetchInterval: 60000,
    placeholderData: (previous) => previous,
  });

  if (!mounted) return <div className="py-20 text-center text-muted">Loading</div>;

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="font-display text-3xl">This page is for the shop</h1>
        <p className="mt-2 text-muted">Log in with the shop&apos;s account to see product orders.</p>
        <Link href="/login" className="btn btn-primary mt-6">Log in</Link>
      </div>
    );
  }

  const counts = data?.counts ?? {};
  const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
  const orders = data?.orders ?? [];

  const chip = (active: boolean) =>
    `shrink-0 rounded-md border-[1.5px] px-4 py-2 text-sm font-medium ${
      active ? "border-arakku bg-arakku text-cotton" : "border-thread bg-white hover:border-ink"
    }`;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <ShopDeskTabs current="orders" />
      <h1 className="font-display text-4xl">Product orders</h1>
      <p className="mt-2 text-muted">
        Orders placed on the website, all cash on delivery. The list refreshes every minute.
      </p>

      <div className="mt-6">
        <label htmlFor="order-search" className="field-label">Find an order</label>
        <input
          id="order-search"
          type="search"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder="Name, phone number or order number"
          className="field"
        />
      </div>

      <div className="-mx-4 mt-4 overflow-x-auto px-4">
        <div className="flex gap-2 pb-2" role="group" aria-label="Filter by status">
          <button type="button" aria-pressed={filter === ""} onClick={() => setFilter("")} className={chip(filter === "")}>
            All ({total})
          </button>
          {ORDER_STATUSES.map((status) => (
            <button
              key={status.id}
              type="button"
              aria-pressed={filter === status.id}
              onClick={() => setFilter(status.id)}
              className={chip(filter === status.id)}
            >
              {status.label} ({counts[status.id] ?? 0})
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6">
        {isLoading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-40 animate-pulse rounded-md bg-thread/60" />
            ))}
          </div>
        ) : isError ? (
          <p className="rounded-md border border-thread bg-white p-5 text-muted">
            The orders could not be loaded. Log out, log in again, then reopen this page.
          </p>
        ) : orders.length === 0 ? (
          <p className="rounded-md border border-thread bg-white p-8 text-center text-muted">
            {search
              ? `Nothing matches "${search}".`
              : filter
                ? `No orders are marked "${orderStatusLabel(filter)}".`
                : "No orders yet. They will appear here as customers place them."}
          </p>
        ) : (
          <ul className="space-y-4">
            {orders.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
