"use client";

import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { Check } from "lucide-react";
import { apiErrorMessage, createBooking } from "@/lib/api";
import { TAILORING_SERVICES, findService } from "@/lib/tailoring";

// Today's date in the customer's own time zone, as YYYY-MM-DD.
function today(): string {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

export default function BookTailoringPage() {
  const [serviceId, setServiceId] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [measureAtShop, setMeasureAtShop] = useState(false);
  const [measurements, setMeasurements] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState("");
  const [neededBy, setNeededBy] = useState("");
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState<{ number: string; service: string } | null>(null);
  // Hidden from people; spam bots fill it in and the server drops the booking.
  const [website, setWebsite] = useState("");

  const service = findService(serviceId);

  const bookingMutation = useMutation({
    mutationFn: createBooking,
    onSuccess: (data) => {
      setConfirmed({ number: data.booking.booking_number, service: data.booking.service });
      window.scrollTo({ top: 0 });
    },
    onError: (err: unknown) => {
      setError(apiErrorMessage(err, "The booking could not be sent. Check your connection and try again."));
    },
  });

  const chooseService = (id: string) => {
    setServiceId(id);
    setMeasurements({});
    setMeasureAtShop(false);
    setError("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!service) {
      setError("Choose a service first.");
      return;
    }

    // Keep only the measurements that were filled in.
    const filled: Record<string, number> = {};
    if (!measureAtShop) {
      for (const field of service.measurements) {
        const value = parseFloat(measurements[field.key] ?? "");
        if (Number.isFinite(value)) filled[field.key] = value;
      }
    }
    // Nothing entered for a stitching service means the shop takes the measurements.
    const shopMeasures =
      service.measurements.length > 0 && (measureAtShop || Object.keys(filled).length === 0);

    bookingMutation.mutate({
      customer_name: name,
      phone,
      service: service.id,
      quantity: Math.max(1, parseInt(quantity, 10) || 1),
      measurements: filled,
      measure_at_shop: shopMeasures,
      notes: notes.trim() || undefined,
      needed_by: neededBy || undefined,
      website: website || undefined,
    });
  };

  const bookAnother = () => {
    setConfirmed(null);
    setServiceId("");
    setMeasurements({});
    setMeasureAtShop(false);
    setNotes("");
    setNeededBy("");
    setQuantity("1");
  };

  if (confirmed) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <div className="rounded-md bg-leaf p-6 text-cotton sm:p-8">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-cotton text-leaf">
            <Check size={24} strokeWidth={3} />
          </span>
          <h1 className="mt-4 font-display text-3xl sm:text-4xl">Booking received</h1>
          <p className="mt-2 text-cotton/90">
            {findService(confirmed.service)?.name ?? "Tailoring"} for {name}
          </p>
          <p className="mt-5 border-t border-cotton/25 pt-5 text-sm text-cotton/75">Your booking number</p>
          <p className="font-display text-3xl tracking-wide">{confirmed.number}</p>
        </div>

        <div className="panel mt-6 p-5 sm:p-6">
          <h2 className="text-lg font-semibold">What to do next</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-muted">
            <li>Save this booking number, or take a screenshot of this page.</li>
            <li>Bring your fabric or garment to the shop and give the number.</li>
            <li>Your details are already with the shop, so there is nothing to explain again.</li>
          </ol>
          <p className="mt-4 border-t border-thread pt-4 text-muted">
            You can{" "}
            <Link href={`/book/status?number=${confirmed.number}`} className="font-medium text-ink underline">
              check the status of this booking
            </Link>{" "}
            at any time with the number and your phone.
          </p>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button type="button" onClick={bookAnother} className="btn btn-primary">
            Book another service
          </button>
          <Link href="/products" className="btn btn-outline">
            Shop the collection
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-display text-4xl sm:text-5xl">Book tailoring</h1>
      <p className="mt-3 max-w-xl text-lg leading-relaxed text-muted">
        Tell the shop what you need before you come. It takes about two minutes, and you do not
        need an account.
      </p>

      <p className="mt-3 text-muted">
        Already booked?{" "}
        <Link href="/book/status" className="font-medium text-ink underline">
          Check your booking status
        </Link>
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-6">
        <div className="absolute -left-[9999px]" aria-hidden="true">
          <label htmlFor="extra-field-2">Leave this empty</label>
          <input
            id="extra-field-2"
            name="extra-field-2"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>
        <fieldset>
          <legend className="text-lg font-semibold">1. Choose a service</legend>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {TAILORING_SERVICES.map((option) => {
              const selected = option.id === serviceId;
              return (
                <label
                  key={option.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-md border-[1.5px] p-4 ${
                    selected ? "border-leaf bg-leaf/5" : "border-thread bg-white hover:border-ink"
                  }`}
                >
                  <input
                    type="radio"
                    name="service"
                    value={option.id}
                    checked={selected}
                    onChange={() => chooseService(option.id)}
                    className="mt-1 accent-leaf"
                  />
                  <span>
                    <span className="block font-semibold">{option.name}</span>
                    <span className="block text-sm text-muted">{option.detail}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {service && (
          <>
            {service.measurements.length > 0 && (
              <section className="panel p-5 sm:p-6">
                <h2 className="text-lg font-semibold">2. Your measurements</h2>
                <p className="mt-1 text-sm text-muted">
                  In inches. Fill in the ones you know and leave the rest empty.
                </p>

                <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-md bg-thread/40 p-3">
                  <input
                    type="checkbox"
                    checked={measureAtShop}
                    onChange={(e) => setMeasureAtShop(e.target.checked)}
                    className="mt-1 h-4 w-4 accent-leaf"
                  />
                  <span>
                    <span className="block font-medium">I will get measured at the shop</span>
                    <span className="block text-sm text-muted">
                      Or I will bring a garment that fits me well.
                    </span>
                  </span>
                </label>

                {!measureAtShop && (
                  <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
                    {service.measurements.map((field) => (
                      <div key={field.key}>
                        <label htmlFor={`m-${field.key}`} className="field-label">
                          {field.label}
                        </label>
                        <input
                          id={`m-${field.key}`}
                          type="number"
                          inputMode="decimal"
                          min={1}
                          max={100}
                          step={0.25}
                          value={measurements[field.key] ?? ""}
                          onChange={(e) =>
                            setMeasurements((current) => ({ ...current, [field.key]: e.target.value }))
                          }
                          aria-describedby={field.hint ? `h-${field.key}` : undefined}
                          className="field"
                        />
                        {field.hint && (
                          <p id={`h-${field.key}`} className="mt-1 text-xs leading-snug text-muted">
                            {field.hint}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            <section className="panel p-5 sm:p-6">
              <h2 className="text-lg font-semibold">
                {service.measurements.length > 0 ? "3" : "2"}. The details
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="notes" className="field-label">
                    {service.notesLabel}
                    {!service.notesRequired && <span className="font-normal text-muted"> (optional)</span>}
                  </label>
                  <textarea
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    required={service.notesRequired}
                    rows={3}
                    maxLength={1000}
                    placeholder={service.notesPlaceholder}
                    className="field resize-none"
                  />
                </div>
                <div>
                  <label htmlFor="quantity" className="field-label">How many pieces</label>
                  <input
                    id="quantity"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={50}
                    step={1}
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="field"
                  />
                </div>
                <div>
                  <label htmlFor="needed_by" className="field-label">
                    Needed by <span className="font-normal text-muted">(optional)</span>
                  </label>
                  <input
                    id="needed_by"
                    type="date"
                    min={today()}
                    value={neededBy}
                    onChange={(e) => setNeededBy(e.target.value)}
                    className="field"
                  />
                </div>
              </div>
            </section>

            <section className="panel p-5 sm:p-6">
              <h2 className="text-lg font-semibold">
                {service.measurements.length > 0 ? "4" : "3"}. About you
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="name" className="field-label">Your name</label>
                  <input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    minLength={2}
                    maxLength={100}
                    autoComplete="name"
                    className="field"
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
              </div>
              <p className="mt-3 text-sm text-muted">
                Only the shop sees your name, phone number and measurements.
              </p>
            </section>
          </>
        )}

        {error && (
          <p role="alert" className="rounded-md border border-rani/40 bg-rani/5 px-4 py-3 text-sm font-medium text-rani">
            {error}
          </p>
        )}

        {service && (
          <button type="submit" disabled={bookingMutation.isPending} className="btn btn-primary w-full py-3.5 text-lg">
            {bookingMutation.isPending ? "Sending booking" : "Send booking"}
          </button>
        )}
      </form>
    </div>
  );
}
