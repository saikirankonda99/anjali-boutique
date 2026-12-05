"use client";

import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { apiErrorMessage, getBookingStatus, type BookingStatus } from "@/lib/api";
import { STATUS_FOR_CUSTOMERS, findService } from "@/lib/tailoring";

function formatDate(value: string | null): string {
  if (!value) return "";
  const date = value.length === 10 ? new Date(`${value}T00:00:00`) : new Date(value);
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
}

const STATUS_COLORS: Record<string, string> = {
  new: "bg-arakku text-cotton",
  confirmed: "bg-indigo text-cotton",
  in_progress: "bg-turmeric text-ink",
  ready: "bg-leaf text-cotton",
  collected: "bg-thread text-ink",
  cancelled: "bg-thread text-ink",
};

function StatusContent() {
  const params = useSearchParams();
  const [bookingNumber, setBookingNumber] = useState(params.get("number") ?? "");
  const [phone, setPhone] = useState("");
  const [booking, setBooking] = useState<BookingStatus | null>(null);
  const [error, setError] = useState("");

  const lookup = useMutation({
    mutationFn: () => getBookingStatus(bookingNumber.trim(), phone.trim()),
    onSuccess: (data) => {
      setBooking(data);
      setError("");
    },
    onError: (err: unknown) => {
      setBooking(null);
      setError(apiErrorMessage(err, "The status could not be checked. Check your connection and try again."));
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    lookup.mutate();
  };

  const meaning = booking ? STATUS_FOR_CUSTOMERS[booking.status] : undefined;

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <h1 className="font-display text-4xl">Check your booking</h1>
      <p className="mt-3 text-lg leading-relaxed text-muted">
        Enter your booking number and the phone number you booked with.
      </p>

      <form onSubmit={handleSubmit} className="panel mt-8 space-y-4 p-5 sm:p-6">
        <div>
          <label htmlFor="booking_number" className="field-label">Booking number</label>
          <input
            id="booking_number"
            value={bookingNumber}
            onChange={(e) => setBookingNumber(e.target.value)}
            required
            minLength={6}
            maxLength={20}
            autoCapitalize="characters"
            autoComplete="off"
            placeholder="BK-2026-A1B2C3"
            className="field uppercase placeholder:normal-case"
          />
        </div>
        <div>
          <label htmlFor="phone" className="field-label">Phone number</label>
          <input
            id="phone"
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
            pattern="[+]?[0-9 ]{7,20}"
            title="Enter your phone number using digits and spaces only"
            autoComplete="tel"
            placeholder="98765 43210"
            className="field"
          />
        </div>
        <button type="submit" disabled={lookup.isPending} className="btn btn-primary w-full py-3.5">
          {lookup.isPending ? "Checking" : "Check status"}
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-5 rounded-md border border-rani/40 bg-rani/5 px-4 py-3 text-sm font-medium text-rani">
          {error}
        </p>
      )}

      {booking && (
        <section aria-live="polite" className="mt-6 overflow-hidden rounded-md border border-thread bg-white">
          <div className={`p-5 sm:p-6 ${STATUS_COLORS[booking.status] ?? "bg-thread text-ink"}`}>
            <p className="text-sm opacity-80">{booking.booking_number}</p>
            <h2 className="mt-1 font-display text-3xl">{meaning?.title ?? booking.status}</h2>
            {meaning && <p className="mt-2 leading-relaxed">{meaning.detail}</p>}
          </div>
          <dl className="grid gap-4 p-5 sm:grid-cols-3 sm:p-6">
            <div>
              <dt className="text-sm text-muted">Service</dt>
              <dd className="font-semibold">
                {findService(booking.service)?.name ?? booking.service}
                {booking.quantity > 1 ? `, ${booking.quantity} pieces` : ""}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Booked on</dt>
              <dd className="font-semibold">{formatDate(booking.created_at)}</dd>
            </div>
            {booking.needed_by && (
              <div>
                <dt className="text-sm text-muted">Needed by</dt>
                <dd className="font-semibold">{formatDate(booking.needed_by)}</dd>
              </div>
            )}
          </dl>
        </section>
      )}

      <p className="mt-8 text-muted">
        Need something new?{" "}
        <Link href="/book" className="font-medium text-ink underline">Book tailoring</Link>
      </p>
    </div>
  );
}

export default function BookingStatusPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-muted">Loading</div>}>
      <StatusContent />
    </Suspense>
  );
}
