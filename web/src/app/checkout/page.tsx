"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getCart, placeOrder } from "@/lib/api";
import { useAuthStore } from "@/lib/store";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { formatINR } from "@/lib/format";

export default function CheckoutPage() {
  const { user } = useAuthStore();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [form, setForm] = useState({
    shipping_name: user?.name || "",
    shipping_phone: user?.phone || "",
    shipping_address: "",
    shipping_city: "",
    shipping_state: "",
    shipping_pincode: "",
    payment_method: "cod",
    notes: "",
  });
  const [error, setError] = useState("");

  const { data: cartData, isLoading: cartLoading } = useQuery({
    queryKey: ["cart"],
    queryFn: getCart,
    enabled: !!user,
  });

  const orderMutation = useMutation({
    mutationFn: placeOrder,
    onSuccess: (data: unknown) => {
      const response = data as {
        order?: { id?: string };
        order_id?: string;
        id?: string;
      };
      const orderId = response?.order?.id || response?.order_id || response?.id;
      // The backend empties the cart once the order is placed.
      queryClient.invalidateQueries({ queryKey: ["cart"] });
      if (orderId) {
        router.push(`/orders/${orderId}`);
      } else {
        console.warn("No order ID in response:", data);
        router.push("/products");
      }
    },
    onError: (err: unknown) => {
      const error = err as { response?: { data?: { detail?: unknown } } };
      const detail = error?.response?.data?.detail;

      let message = "Failed to place order. Please try again.";
      if (typeof detail === "string") {
        message = detail;
      } else if (Array.isArray(detail) && detail.length > 0) {
        const firstError = detail[0] as { msg?: string; loc?: string[] };
        const field = firstError?.loc?.[firstError.loc.length - 1] || "field";
        message = `${field}: ${firstError?.msg || "invalid value"}`;
      }
      setError(message);
    },
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    // Match backend OrderCreate schema exactly
    const orderPayload = {
      shipping_address: {
        full_name: form.shipping_name,
        phone: form.shipping_phone,
        address_line1: form.shipping_address,
        city: form.shipping_city,
        state: form.shipping_state,
        pincode: form.shipping_pincode,
        country: "India",
      },
      notes: form.notes || undefined,
    };

    orderMutation.mutate(orderPayload as never);
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="font-display text-3xl">Log in to check out</h1>
        <Link href="/login" className="btn btn-primary mt-6">Log in</Link>
      </div>
    );
  }

  if (cartLoading) {
    return <div className="py-20 text-center text-muted">Loading</div>;
  }

  const items = cartData?.items ?? [];
  const subtotal = cartData?.subtotal ?? 0;

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="font-display text-3xl">Your cart is empty</h1>
        <p className="mt-2 text-muted">Add something to your cart before checking out.</p>
        <Link href="/products" className="btn btn-primary mt-6">Shop the collection</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <Link href="/cart" className="inline-flex items-center gap-1.5 text-sm font-medium hover:text-arakku hover:underline">
        <ArrowLeft size={16} /> Back to cart
      </Link>

      <h1 className="mt-4 font-display text-4xl">Checkout</h1>

      <div className="mt-8 grid gap-8 md:grid-cols-3">
        {/* The Place order button sits outside this form and submits it by id,
            so the browser checks the required fields first. */}
        <form id="checkout-form" onSubmit={handleSubmit} className="space-y-6 md:col-span-2">
          <section className="panel p-5 sm:p-6">
            <h2 className="text-lg font-semibold">Delivery address</h2>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="shipping_name" className="field-label">Full name</label>
                <input id="shipping_name" name="shipping_name" value={form.shipping_name} onChange={handleChange}
                  required autoComplete="name" className="field" />
              </div>

              <div>
                <label htmlFor="shipping_phone" className="field-label">Phone</label>
                <input id="shipping_phone" name="shipping_phone" type="tel" inputMode="tel" value={form.shipping_phone}
                  onChange={handleChange} required autoComplete="tel" placeholder="+91 98765 43210" className="field" />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="shipping_address" className="field-label">Address</label>
                <textarea id="shipping_address" name="shipping_address" value={form.shipping_address} onChange={handleChange}
                  required rows={2} autoComplete="street-address" placeholder="House number, street, landmark"
                  className="field resize-none" />
              </div>

              <div>
                <label htmlFor="shipping_city" className="field-label">City</label>
                <input id="shipping_city" name="shipping_city" value={form.shipping_city} onChange={handleChange}
                  required autoComplete="address-level2" className="field" />
              </div>

              <div>
                <label htmlFor="shipping_state" className="field-label">State</label>
                <input id="shipping_state" name="shipping_state" value={form.shipping_state} onChange={handleChange}
                  required autoComplete="address-level1" className="field" />
              </div>

              <div>
                <label htmlFor="shipping_pincode" className="field-label">PIN code</label>
                <input id="shipping_pincode" name="shipping_pincode" value={form.shipping_pincode} onChange={handleChange}
                  required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} title="Enter the 6-digit PIN code"
                  autoComplete="postal-code" placeholder="500001" className="field" />
              </div>
            </div>
          </section>

          <section className="panel p-5 sm:p-6">
            <h2 className="text-lg font-semibold">Payment</h2>
            <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-md border-[1.5px] border-leaf bg-leaf/5 p-4">
              <input type="radio" name="payment_method" value="cod" checked={form.payment_method === "cod"}
                onChange={handleChange} className="mt-1 accent-leaf" />
              <span>
                <span className="block font-semibold">Cash on delivery</span>
                <span className="block text-sm text-muted">Pay when your order reaches you.</span>
              </span>
            </label>
            <p className="mt-3 text-sm text-muted">Online payment is not available yet.</p>
          </section>

          <section className="panel p-5 sm:p-6">
            <label htmlFor="notes" className="field-label">
              Note for your order <span className="font-normal text-muted">(optional)</span>
            </label>
            <textarea id="notes" name="notes" value={form.notes} onChange={handleChange} rows={2}
              placeholder="Anything we should know about delivery" className="field resize-none" />
          </section>
        </form>

        <div>
          <div className="panel p-6 md:sticky md:top-24">
            <h2 className="text-lg font-semibold">Order summary</h2>

            <ul className="mt-4 max-h-64 space-y-3 overflow-y-auto">
              {items.map((item) => (
                <li key={item.id} className="flex justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate">{item.name}</p>
                    <p className="text-muted">Qty {item.quantity}</p>
                  </div>
                  <p className="whitespace-nowrap font-medium">{formatINR(item.line_total)}</p>
                </li>
              ))}
            </ul>

            <dl className="mt-4 space-y-2 border-t border-thread pt-4">
              <div className="flex justify-between text-muted">
                <dt>Subtotal</dt>
                <dd>{formatINR(subtotal)}</dd>
              </div>
              <div className="flex justify-between text-muted">
                <dt>Delivery</dt>
                <dd className="font-medium text-leaf">Free</dd>
              </div>
              <div className="flex justify-between border-t border-thread pt-3 text-lg font-semibold">
                <dt>Total</dt>
                <dd>{formatINR(subtotal)}</dd>
              </div>
            </dl>

            {error && (
              <p role="alert" className="mt-4 rounded-md border border-rani/40 bg-rani/5 px-4 py-3 text-sm font-medium text-rani">
                {error}
              </p>
            )}

            <button type="submit" form="checkout-form" disabled={orderMutation.isPending}
              className="btn btn-primary mt-5 w-full py-3.5">
              {orderMutation.isPending ? "Placing order" : "Place order"}
            </button>

            <p className="mt-3 text-center text-sm text-muted">You pay {formatINR(subtotal)} in cash on delivery.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
