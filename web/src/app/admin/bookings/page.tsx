"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useState } from "react";
import { MessageCircle, Phone } from "lucide-react";
import {
  apiErrorMessage,
  deleteBooking,
  getAdminBookings,
  setBookingPayment,
  updateBooking,
  type Booking,
} from "@/lib/api";
import { useAuthStore } from "@/lib/store";
import { BOOKING_STATUSES, findService, statusLabel } from "@/lib/tailoring";
import { formatShortDate, whatsappLink } from "@/lib/format";
import ShopDeskTabs from "@/components/ShopDeskTabs";
import { DeleteControl, PaymentBox } from "@/components/ShopDeskTools";

// The message WhatsApp opens with. The shop can edit it before sending.
function whatsappMessage(booking: Booking, serviceName: string): string {
  const intro = `Hello ${booking.customer_name}, this is Anjali Boutique.`;
  const about = `${serviceName.toLowerCase()} booking ${booking.booking_number}`;
  switch (booking.status) {
    case "ready":
      return `${intro} Your ${about} is ready. You can collect it from the shop.`;
    case "confirmed":
      return `${intro} Your ${about} is confirmed.`;
    case "in_progress":
      return `${intro} Work has started on your ${about}.`;
    default:
      return `${intro} This is about your ${about}.`;
  }
}

const STATUS_STYLES: Record<string, string> = {
  new: "bg-rani text-cotton",
  confirmed: "bg-indigo text-cotton",
  in_progress: "bg-turmeric text-ink",
  ready: "bg-leaf text-cotton",
  collected: "bg-thread text-ink",
  cancelled: "bg-thread text-muted",
};

function BookingCard({ booking }: { booking: Booking }) {
  const queryClient = useQueryClient();
  const service = findService(booking.service);
  const [shopNotes, setShopNotes] = useState(booking.shop_notes ?? "");
  const [error, setError] = useState("");

  const [amountText, setAmountText] = useState(booking.amount != null ? String(Number(booking.amount)) : "");

  const refresh = () => {
    setError("");
    queryClient.invalidateQueries({ queryKey: ["admin-bookings"] });
    queryClient.invalidateQueries({ queryKey: ["admin-payments"] });
  };
  const failed = (fallback: string) => (err: unknown) => setError(apiErrorMessage(err, fallback));

  const mutation = useMutation({
    mutationFn: (changes: { status?: string; shop_notes?: string; amount?: number | null }) =>
      updateBooking(booking.id, changes),
    onSuccess: refresh,
    onError: failed("The change was not saved. Try again."),
  });
  const payment = useMutation({
    mutationFn: (change: { paid: boolean; method?: string }) => setBookingPayment(booking.id, change.paid, change.method),
    onSuccess: refresh,
    onError: failed("The payment was not saved. Try again."),
  });
  const removal = useMutation({
    mutationFn: () => deleteBooking(booking.id),
    onSuccess: refresh,
    onError: failed("The booking was not deleted. Try again."),
  });

  const paid = booking.payment_status === "paid";
  const savedAmount = booking.amount != null ? String(Number(booking.amount)) : "";
  const amountChanged = amountText.trim() !== savedAmount;
  const saveAmount = () => {
    const text = amountText.trim();
    if (text === "") {
      mutation.mutate({ amount: null });
      return;
    }
    const value = Number(text);
    if (!Number.isFinite(value) || value < 0) {
      setError("Enter the amount in rupees, numbers only.");
      return;
    }
    mutation.mutate({ amount: value });
  };

  const measured = service?.measurements.filter((field) => booking.measurements[field.key] !== undefined) ?? [];
  const notesChanged = shopNotes.trim() !== (booking.shop_notes ?? "");

  return (
    <li className="panel p-5">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div>
          <p className="text-sm text-muted">
            {booking.booking_number}, booked {formatShortDate(booking.created_at)}
          </p>
          <h2 className="mt-0.5 text-xl font-semibold">{booking.customer_name}</h2>
        </div>
        <span className={`rounded-sm px-2.5 py-1 text-sm font-semibold ${STATUS_STYLES[booking.status] ?? "bg-thread"}`}>
          {statusLabel(booking.status)}
        </span>
      </div>

      <p className="mt-3 text-lg">
        <span className="font-semibold">{service?.name ?? booking.service}</span>
        {booking.quantity > 1 && <span>, {booking.quantity} pieces</span>}
      </p>
      {booking.needed_by && (
        <p className="mt-1">
          Needed by <span className="font-semibold">{formatShortDate(booking.needed_by)}</span>
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <a href={`tel:${booking.phone}`} className="btn btn-outline">
          <Phone size={18} /> Call {booking.phone}
        </a>
        <a
          href={whatsappLink(booking.phone, whatsappMessage(booking, service?.name ?? "tailoring"))}
          target="_blank"
          rel="noopener noreferrer"
          className={booking.status === "ready" ? "btn bg-leaf text-cotton hover:bg-leaf-deep" : "btn btn-outline"}
        >
          <MessageCircle size={18} />
          {booking.status === "ready" ? "Tell customer it is ready" : "WhatsApp"}
        </a>
      </div>

      {service && service.measurements.length > 0 && (
        <div className="mt-5 border-t border-thread pt-4">
          <h3 className="font-semibold">Measurements</h3>
          {measured.length > 0 ? (
            <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
              {measured.map((field) => (
                <div key={field.key}>
                  <dt className="text-sm text-muted">{field.label}</dt>
                  <dd className="font-semibold">{booking.measurements[field.key]} in</dd>
                </div>
              ))}
            </dl>
          ) : null}
          {booking.measure_at_shop && (
            <p className="mt-2 text-muted">To be measured at the shop, or from a sample garment.</p>
          )}
          {!booking.measure_at_shop && measured.length < service.measurements.length && (
            <p className="mt-2 text-sm text-muted">
              Not given:{" "}
              {service.measurements
                .filter((field) => booking.measurements[field.key] === undefined)
                .map((field) => field.label)
                .join(", ")}
            </p>
          )}
        </div>
      )}

      {booking.notes && (
        <div className="mt-4 border-t border-thread pt-4">
          <h3 className="font-semibold">{service?.notesLabel ?? "Notes"}</h3>
          <p className="mt-1 whitespace-pre-wrap">{booking.notes}</p>
        </div>
      )}

      <div className="mt-4 grid gap-4 border-t border-thread pt-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`status-${booking.id}`} className="field-label">Status</label>
          <select
            id={`status-${booking.id}`}
            value={booking.status}
            disabled={mutation.isPending}
            onChange={(e) => mutation.mutate({ status: e.target.value })}
            className="field"
          >
            {BOOKING_STATUSES.map((status) => (
              <option key={status.id} value={status.id}>
                {status.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`shop-notes-${booking.id}`} className="field-label">
            Shop note <span className="font-normal text-muted">(customers do not see this)</span>
          </label>
          <textarea
            id={`shop-notes-${booking.id}`}
            value={shopNotes}
            onChange={(e) => setShopNotes(e.target.value)}
            rows={2}
            maxLength={1000}
            className="field resize-none"
          />
          {notesChanged && (
            <button
              type="button"
              disabled={mutation.isPending}
              onClick={() => mutation.mutate({ shop_notes: shopNotes })}
              className="btn btn-primary mt-2"
            >
              Save note
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 grid gap-4 border-t border-thread pt-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`amount-${booking.id}`} className="field-label">
            Amount for this work <span className="font-normal text-muted">(rupees, customers do not see this)</span>
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              id={`amount-${booking.id}`}
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              value={amountText}
              disabled={paid}
              onChange={(e) => setAmountText(e.target.value)}
              placeholder="0"
              className="field w-auto min-w-[8rem] flex-1 disabled:bg-thread/40"
            />
            {amountChanged && !paid && (
              <button type="button" disabled={mutation.isPending} onClick={saveAmount} className="btn btn-primary">
                Save amount
              </button>
            )}
          </div>
        </div>
        <PaymentBox
          id={booking.id}
          paid={paid}
          method={booking.payment_method}
          paidAt={booking.paid_at}
          amount={booking.amount}
          busy={payment.isPending}
          blockedReason={booking.amount == null ? "Save the amount first, then mark it paid." : undefined}
          onChange={(nowPaid, method) => payment.mutate({ paid: nowPaid, method })}
        />
      </div>

      <div className="mt-4 border-t border-thread pt-4">
        <DeleteControl
          label="Delete this booking"
          question={`Delete booking ${booking.booking_number}?`}
          detail="It is removed for good and cannot be brought back. Use this for test bookings, spam and mistakes. For a real booking the customer no longer wants, set the status to Cancelled instead."
          confirmLabel="Delete the booking"
          busy={removal.isPending}
          onDelete={() => removal.mutate()}
        />
      </div>

      {error && (
        <p role="alert" className="mt-3 rounded-md border border-rani/40 bg-rani/5 px-4 py-3 text-sm font-medium text-rani">
          {error}
        </p>
      )}
    </li>
  );
}

export default function AdminBookingsPage() {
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
    queryKey: ["admin-bookings", filter, search],
    queryFn: () => getAdminBookings(filter || undefined, search || undefined),
    placeholderData: (previous) => previous,
    enabled: isAdmin,
    refetchInterval: 60000,
  });

  if (!mounted) return <div className="py-20 text-center text-muted">Loading</div>;

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="font-display text-3xl">This page is for the shop</h1>
        <p className="mt-2 text-muted">Log in with the shop&apos;s account to see tailoring bookings.</p>
        <Link href="/login" className="btn btn-primary mt-6">Log in</Link>
      </div>
    );
  }

  const counts = data?.counts ?? {};
  const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
  const bookings = data?.bookings ?? [];

  const chip = (active: boolean) =>
    `shrink-0 rounded-md border-[1.5px] px-4 py-2 text-sm font-medium ${
      active ? "border-arakku bg-arakku text-cotton" : "border-thread bg-white hover:border-ink"
    }`;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <ShopDeskTabs current="bookings" />
      <h1 className="font-display text-4xl">Tailoring bookings</h1>
      <p className="mt-2 text-muted">New bookings from the website appear here. The list refreshes every minute.</p>

      <div className="mt-6">
        <label htmlFor="booking-search" className="field-label">Find a booking</label>
        <input
          id="booking-search"
          type="search"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder="Name, phone number or booking number"
          className="field"
        />
      </div>

      <div className="-mx-4 mt-4 overflow-x-auto px-4">
        <div className="flex gap-2 pb-2" role="group" aria-label="Filter by status">
          <button type="button" aria-pressed={filter === ""} onClick={() => setFilter("")} className={chip(filter === "")}>
            All ({total})
          </button>
          {BOOKING_STATUSES.map((status) => (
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
            The bookings could not be loaded. Log out, log in again, then reopen this page.
          </p>
        ) : bookings.length === 0 ? (
          <p className="rounded-md border border-thread bg-white p-8 text-center text-muted">
            {search
              ? `Nothing matches "${search}".`
              : filter
                ? `No bookings are marked "${statusLabel(filter)}".`
                : "No bookings yet. They will appear here as customers send them."}
          </p>
        ) : (
          <ul className="space-y-4">
            {bookings.map((booking) => (
              <BookingCard key={booking.id} booking={booking} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
