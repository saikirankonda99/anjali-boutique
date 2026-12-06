"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useState } from "react";
import { MessageCircle, Phone, Plus, X } from "lucide-react";
import {
  apiErrorMessage,
  createShopOrder,
  deleteOrder,
  getAdminOrders,
  getAdminProducts,
  setOrderPayment,
  updateOrderStatus,
  type ShopOrder,
  type ShopProduct,
} from "@/lib/api";
import { PAYMENT_METHODS, formatINR, formatShortDate, whatsappLink } from "@/lib/format";
import { useAuthStore } from "@/lib/store";
import ShopDeskTabs from "@/components/ShopDeskTabs";
import { DeleteControl, PaymentBox } from "@/components/ShopDeskTools";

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
      return order.payment_status === "paid"
        ? `${intro} Your ${about} is on its way.`
        : `${intro} Your ${about} is on its way. Please keep ${formatINR(order.total_amount)} ready to pay on delivery.`;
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

  const refreshAll = () => {
    setError("");
    queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
    queryClient.invalidateQueries({ queryKey: ["admin-payments"] });
  };
  const payment = useMutation({
    mutationFn: (change: { paid: boolean; method?: string }) => setOrderPayment(order.id, change.paid, change.method),
    onSuccess: refreshAll,
    onError: (err: unknown) => setError(apiErrorMessage(err, "The payment was not saved. Try again.")),
  });
  const removal = useMutation({
    mutationFn: () => deleteOrder(order.id),
    onSuccess: refreshAll,
    onError: (err: unknown) => setError(apiErrorMessage(err, "The order was not deleted. Try again.")),
  });

  const paid = order.payment_status === "paid";
  const fromShop = order.source === "shop";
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
            {order.order_number}, {fromShop ? "entered by the shop" : "ordered on the website"}{" "}
            {formatShortDate(order.created_at)}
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
        <span>{cancelled || paid ? "Total" : fromShop ? "To collect" : "To collect on delivery"}</span>
        <span>{formatINR(order.total_amount)}</span>
      </p>

      <div className="mt-4 border-t border-thread pt-4">
        <h3 className="font-semibold">{fromShop ? "Customer" : "Deliver to"}</h3>
        <address className="mt-1 not-italic leading-relaxed">
          <span className="block">{name}</span>
          {(address.address_line1 || address.address_line2) && (
            <span className="block whitespace-pre-wrap">
              {address.address_line1 ?? ""}
              {address.address_line2 ? `, ${address.address_line2}` : ""}
            </span>
          )}
          {(address.city || address.state || address.pincode) && (
            <span className="block">
              {[address.city, address.state].filter(Boolean).join(", ")}
              {address.pincode ? ` ${address.pincode}` : ""}
            </span>
          )}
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

      <div className="mt-4 grid gap-4 border-t border-thread pt-4 sm:grid-cols-2">
        <div>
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
        <PaymentBox
          id={order.id}
          paid={paid}
          method={order.payment_method}
          paidAt={order.paid_at}
          amount={order.total_amount}
          busy={payment.isPending}
          blockedReason={cancelled ? "Cancelled, so there is nothing to collect." : undefined}
          quiet={cancelled}
          onChange={(nowPaid, method) => payment.mutate({ paid: nowPaid, method })}
        />
      </div>

      {cancelled && (
        <div className="mt-4 border-t border-thread pt-4">
          <DeleteControl
            label="Delete this order"
            question={`Delete order ${order.order_number}?`}
            detail="It is removed for good and cannot be brought back. Use this for test orders and mistakes."
            confirmLabel="Delete the order"
            busy={removal.isPending}
            onDelete={() => removal.mutate()}
          />
        </div>
      )}

      {confirmingCancel && (
        <div role="alertdialog" aria-label="Cancel this order" className="mt-4 rounded-md border border-rani/40 bg-rani/5 p-4">
          <p className="font-semibold">Cancel order {order.order_number}?</p>
          <p className="mt-1 text-sm text-muted">
            The items go back into stock. A cancelled order cannot be reopened, but it can then be deleted.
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

interface OrderLine {
  key: number;
  productId: string;
  quantity: string;
  size: string;
  color: string;
}

// For orders taken by phone, on WhatsApp or over the counter.
function AddOrderForm({ onDone }: { onDone: () => void }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [lines, setLines] = useState<OrderLine[]>([{ key: 1, productId: "", quantity: "1", size: "", color: "" }]);
  const [handedOver, setHandedOver] = useState(false);
  const [paid, setPaid] = useState(false);
  const [method, setMethod] = useState("cash");
  const [error, setError] = useState("");

  const { data, isLoading } = useQuery({ queryKey: ["admin-products"], queryFn: getAdminProducts });
  const products: ShopProduct[] = data?.products ?? [];
  const byId = new Map(products.map((product) => [product.id, product]));

  const mutation = useMutation({
    mutationFn: createShopOrder,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      queryClient.invalidateQueries({ queryKey: ["admin-payments"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      onDone();
    },
    onError: (err: unknown) => setError(apiErrorMessage(err, "The order was not saved. Try again.")),
  });

  const change = (key: number, changes: Partial<OrderLine>) => {
    setError("");
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...changes } : line)));
  };

  const total = lines.reduce((sum, line) => {
    const product = byId.get(line.productId);
    if (!product) return sum;
    const price = Number(product.discount_price ?? product.price);
    return sum + price * (parseInt(line.quantity, 10) || 0);
  }, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (lines.some((line) => !line.productId)) {
      setError("Choose a product on every line, or remove the empty line.");
      return;
    }
    if (lines.some((line) => (parseInt(line.quantity, 10) || 0) < 1)) {
      setError("Enter how many pieces on every line.");
      return;
    }
    mutation.mutate({
      customer_name: name,
      phone: phone.trim() || undefined,
      address: address.trim() || undefined,
      items: lines.map((line) => ({
        product_id: line.productId,
        quantity: parseInt(line.quantity, 10),
        size: line.size || undefined,
        color: line.color || undefined,
      })),
      handed_over: handedOver,
      paid,
      method: paid ? method : undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="new-order-name" className="field-label">Customer name</label>
          <input id="new-order-name" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={100} className="field" />
        </div>
        <div>
          <label htmlFor="new-order-phone" className="field-label">
            Phone <span className="font-normal text-muted">(optional)</span>
          </label>
          <input id="new-order-phone" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} className="field" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="new-order-address" className="field-label">
            Address <span className="font-normal text-muted">(only if it has to be delivered)</span>
          </label>
          <textarea id="new-order-address" value={address} onChange={(e) => setAddress(e.target.value)} rows={2} maxLength={500} className="field resize-none" />
        </div>
      </div>

      <fieldset>
        <legend className="field-label">What they are buying</legend>
        {isLoading ? (
          <p className="text-muted">Loading the products</p>
        ) : (
          <ul className="space-y-3">
            {lines.map((line, index) => {
              const product = byId.get(line.productId);
              return (
                <li key={line.key} className="rounded-md border border-thread bg-cotton p-3">
                  <div className="flex gap-2">
                    <div className="min-w-0 flex-1">
                      <label htmlFor={`line-product-${line.key}`} className="sr-only">Product {index + 1}</label>
                      <select
                        id={`line-product-${line.key}`}
                        value={line.productId}
                        onChange={(e) => change(line.key, { productId: e.target.value, size: "", color: "" })}
                        className="field"
                      >
                        <option value="">Choose a product</option>
                        {products.map((option) => (
                          <option key={option.id} value={option.id} disabled={option.stock_quantity <= 0}>
                            {option.name} ({formatINR(option.discount_price ?? option.price)},{" "}
                            {option.stock_quantity <= 0 ? "sold out" : `${option.stock_quantity} in stock`})
                          </option>
                        ))}
                      </select>
                    </div>
                    {lines.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Remove product ${index + 1}`}
                        onClick={() => setLines((current) => current.filter((other) => other.key !== line.key))}
                        className="btn btn-outline px-3"
                      >
                        <X size={18} />
                      </button>
                    )}
                  </div>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    <div>
                      <label htmlFor={`line-qty-${line.key}`} className="text-sm text-muted">Pieces</label>
                      <input
                        id={`line-qty-${line.key}`}
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={product ? Math.max(product.stock_quantity, 1) : 100}
                        step={1}
                        value={line.quantity}
                        onChange={(e) => change(line.key, { quantity: e.target.value })}
                        className="field"
                      />
                    </div>
                    <div>
                      <label htmlFor={`line-size-${line.key}`} className="text-sm text-muted">Size</label>
                      <select
                        id={`line-size-${line.key}`}
                        value={line.size}
                        disabled={!product?.sizes?.length}
                        onChange={(e) => change(line.key, { size: e.target.value })}
                        className="field disabled:bg-thread/40"
                      >
                        <option value="">{product?.sizes?.length ? "Any" : "None"}</option>
                        {(product?.sizes ?? []).map((size) => (
                          <option key={size} value={size}>{size}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor={`line-color-${line.key}`} className="text-sm text-muted">Colour</label>
                      <select
                        id={`line-color-${line.key}`}
                        value={line.color}
                        disabled={!product?.colors?.length}
                        onChange={(e) => change(line.key, { color: e.target.value })}
                        className="field disabled:bg-thread/40"
                      >
                        <option value="">{product?.colors?.length ? "Any" : "None"}</option>
                        {(product?.colors ?? []).map((color) => (
                          <option key={color} value={color}>{color}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <button
          type="button"
          onClick={() =>
            setLines((current) => [
              ...current,
              { key: Math.max(...current.map((line) => line.key)) + 1, productId: "", quantity: "1", size: "", color: "" },
            ])
          }
          className="btn btn-outline mt-3"
        >
          <Plus size={18} /> Add another product
        </button>
      </fieldset>

      <p className="flex justify-between border-t border-thread pt-4 text-lg font-semibold">
        <span>Total</span>
        <span>{formatINR(total)}</span>
      </p>

      <div className="space-y-3">
        <label className="flex items-start gap-3">
          <input type="checkbox" checked={handedOver} onChange={(e) => setHandedOver(e.target.checked)} className="mt-1 h-5 w-5 accent-leaf" />
          <span>The customer already has the items</span>
        </label>
        <label className="flex items-start gap-3">
          <input type="checkbox" checked={paid} onChange={(e) => setPaid(e.target.checked)} className="mt-1 h-5 w-5 accent-leaf" />
          <span>The customer has already paid</span>
        </label>
        {paid && (
          <div className="sm:max-w-xs">
            <label htmlFor="new-order-method" className="field-label">Paid by</label>
            <select id="new-order-method" value={method} onChange={(e) => setMethod(e.target.value)} className="field">
              {PAYMENT_METHODS.map((option) => (
                <option key={option.id} value={option.id}>{option.label}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-md border border-rani/40 bg-rani/5 px-4 py-3 text-sm font-medium text-rani">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={mutation.isPending || isLoading} className="btn btn-primary">
          {mutation.isPending ? "Saving" : "Save the order"}
        </button>
        <button type="button" onClick={onDone} className="btn btn-outline">Cancel</button>
      </div>
    </form>
  );
}

export default function AdminOrdersPage() {
  const { user } = useAuthStore();
  const [mounted, setMounted] = useState(false);
  const [filter, setFilter] = useState("");
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [adding, setAdding] = useState(false);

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
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl">Product orders</h1>
          <p className="mt-2 text-muted">
            Orders from the website and orders you enter yourself. The list refreshes every minute.
          </p>
        </div>
        {!adding && (
          <button type="button" onClick={() => setAdding(true)} className="btn btn-primary">
            Add an order
          </button>
        )}
      </div>

      {adding && (
        <section className="panel mt-6 p-5 sm:p-6">
          <h2 className="text-lg font-semibold">New order</h2>
          <p className="mb-4 mt-1 text-muted">For an order taken by phone, on WhatsApp or in the shop. Stock goes down when you save.</p>
          <AddOrderForm onDone={() => setAdding(false)} />
        </section>
      )}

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
