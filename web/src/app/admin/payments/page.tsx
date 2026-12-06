"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getPayments } from "@/lib/api";
import { formatINR, paymentMethodLabel } from "@/lib/format";
import { useAuthStore } from "@/lib/store";
import ShopDeskTabs from "@/components/ShopDeskTabs";

// "5 Dec, 4:30 pm" in Indian time, whichever country the page is opened in.
function formatPaidAt(value: string): string {
  return new Date(value).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function AdminPaymentsPage() {
  const { user } = useAuthStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isAdmin = mounted && user?.role === "admin";

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-payments"],
    queryFn: getPayments,
    enabled: isAdmin,
    refetchInterval: 60000,
  });

  if (!mounted) return <div className="py-20 text-center text-muted">Loading</div>;

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="font-display text-3xl">This page is for the shop</h1>
        <p className="mt-2 text-muted">Log in with the shop&apos;s account to see payments.</p>
        <Link href="/login" className="btn btn-primary mt-6">Log in</Link>
      </div>
    );
  }

  const waiting = data ? data.to_collect.orders + data.to_collect.bookings : 0;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <ShopDeskTabs current="payments" />
      <h1 className="font-display text-4xl">Payments</h1>
      <p className="mt-2 text-muted">
        Money you have marked as received on orders and bookings. Days and months follow Indian time.
      </p>

      {isLoading ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-md bg-thread/60" />
          ))}
        </div>
      ) : isError || !data ? (
        <p className="mt-6 rounded-md border border-thread bg-white p-5 text-muted">
          The payments could not be loaded. Log out, log in again, then reopen this page.
        </p>
      ) : (
        <>
          <dl className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="panel p-5">
              <dt className="text-muted">Received today</dt>
              <dd className="mt-1 font-display text-4xl text-leaf">{formatINR(data.today.total)}</dd>
              <dd className="mt-1 text-sm text-muted">
                {data.today.payments} {data.today.payments === 1 ? "payment" : "payments"}
              </dd>
            </div>
            <div className="panel p-5">
              <dt className="text-muted">Received this month</dt>
              <dd className="mt-1 font-display text-4xl text-leaf">{formatINR(data.month.total)}</dd>
              <dd className="mt-1 text-sm text-muted">
                {data.month.payments} {data.month.payments === 1 ? "payment" : "payments"}
              </dd>
            </div>
            <div className="panel p-5">
              <dt className="text-muted">Still to collect</dt>
              <dd className="mt-1 font-display text-4xl text-rani">{formatINR(data.to_collect.total)}</dd>
              <dd className="mt-1 text-sm text-muted">
                {waiting === 0
                  ? "Nothing is waiting"
                  : [
                      data.to_collect.orders > 0 &&
                        `${data.to_collect.orders} ${data.to_collect.orders === 1 ? "order" : "orders"}`,
                      data.to_collect.bookings > 0 &&
                        `${data.to_collect.bookings} ${data.to_collect.bookings === 1 ? "booking" : "bookings"}`,
                    ]
                      .filter(Boolean)
                      .join(" and ")}
              </dd>
            </div>
          </dl>

          {data.by_method.length > 0 && (
            <section className="mt-8">
              <h2 className="text-lg font-semibold">This month, by how it was paid</h2>
              <ul className="mt-3 flex flex-wrap gap-3">
                {data.by_method.map((row) => (
                  <li key={row.method ?? "other"} className="rounded-md border border-thread bg-white px-4 py-3">
                    <span className="text-muted">{paymentMethodLabel(row.method)}</span>{" "}
                    <span className="font-semibold">{formatINR(row.total)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="mt-8">
            <h2 className="text-lg font-semibold">Payments received</h2>
            {data.recent.length === 0 ? (
              <p className="mt-3 rounded-md border border-thread bg-white p-8 text-center text-muted">
                Nothing is marked as paid yet. Open an order or a booking and press &quot;Mark as paid&quot; when the
                customer pays.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-thread rounded-md border border-thread bg-white">
                {data.recent.map((row) => (
                  <li key={`${row.kind}-${row.id}`} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3">
                    <div className="min-w-0">
                      <p className="font-medium">{row.customer_name || "Customer"}</p>
                      <p className="text-sm text-muted">
                        {row.kind === "order" ? "Order" : "Tailoring"} {row.number}, {formatPaidAt(row.paid_at)}
                      </p>
                    </div>
                    <p className="whitespace-nowrap">
                      <span className="font-semibold">{formatINR(row.amount)}</span>{" "}
                      <span className="text-sm text-muted">{paymentMethodLabel(row.method)}</span>
                    </p>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-sm text-muted">
              To correct a payment, open its order or booking and press &quot;Mark as not paid&quot;.
            </p>
          </section>
        </>
      )}
    </div>
  );
}
