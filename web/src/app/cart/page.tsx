"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getCart, removeFromCart } from "@/lib/api";
import { useAuthStore } from "@/lib/store";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import ProductImage from "@/components/ProductImage";
import { formatINR } from "@/lib/format";

function EmptyState({ title, text, href, action }: { title: string; text: string; href: string; action: string }) {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="font-display text-3xl">{title}</h1>
      <p className="mt-2 text-muted">{text}</p>
      <Link href={href} className="btn btn-primary mt-6">{action}</Link>
    </div>
  );
}

export default function CartPage() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["cart"],
    queryFn: getCart,
    enabled: !!user,
  });

  const removeMutation = useMutation({
    mutationFn: removeFromCart,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["cart"] }),
  });

  if (!user) {
    return <EmptyState title="Log in to see your cart" text="Your cart is saved to your account." href="/login" action="Log in" />;
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="mb-4 h-24 animate-pulse rounded-md bg-thread/60" />
        ))}
      </div>
    );
  }

  const items = data?.items ?? [];
  const subtotal = data?.subtotal ?? 0;

  if (items.length === 0) {
    return <EmptyState title="Your cart is empty" text="Pieces you add will show up here." href="/products" action="Shop the collection" />;
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="font-display text-4xl">Your cart</h1>
      <p className="mt-1 text-muted">
        {items.length} {items.length === 1 ? "item" : "items"}
      </p>

      <div className="mt-8 grid gap-8 md:grid-cols-3">
        <ul className="md:col-span-2">
          {items.map((item) => (
            <li key={item.id} className="flex gap-4 border-b border-thread py-4 first:border-t">
              <div className="h-24 w-[4.5rem] shrink-0 overflow-hidden rounded-md border border-thread">
                <ProductImage alt={item.name} compact />
              </div>
              <div className="min-w-0 flex-1">
                <Link href={`/products/${item.product_id}`} className="font-medium leading-snug hover:text-arakku hover:underline">
                  {item.name}
                </Link>
                <p className="mt-1 text-sm text-muted">
                  {[item.size && `Size ${item.size}`, item.color, `Qty ${item.quantity}`].filter(Boolean).join(", ")}
                </p>
                <p className="mt-1 text-sm text-muted">{formatINR(item.unit_price)} each</p>
              </div>
              <div className="flex shrink-0 flex-col items-end justify-between">
                <p className="font-semibold">{formatINR(item.line_total)}</p>
                <button
                  onClick={() => removeMutation.mutate(item.id)}
                  disabled={removeMutation.isPending}
                  aria-label={`Remove ${item.name}`}
                  className="flex h-11 w-11 items-center justify-center rounded-md text-muted hover:bg-thread/50 hover:text-rani"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </li>
          ))}
        </ul>

        <div>
          <div className="panel p-6 md:sticky md:top-24">
            <h2 className="text-lg font-semibold">Order summary</h2>
            <dl className="mt-4 space-y-3">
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
            <Link href="/checkout" className="btn btn-primary mt-6 w-full py-3.5">
              Go to checkout
            </Link>
            <Link href="/products" className="mt-4 block text-center text-sm font-medium underline hover:text-arakku">
              Keep shopping
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
