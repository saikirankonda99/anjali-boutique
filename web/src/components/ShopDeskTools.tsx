"use client";

import { useState } from "react";
import { Check, Trash2 } from "lucide-react";
import { PAYMENT_METHODS, formatINR, formatShortDate, paymentMethodLabel } from "@/lib/format";

// Paid or not paid, and how. Shared by product orders and tailoring bookings.
export function PaymentBox({
  id,
  paid,
  method,
  paidAt,
  amount,
  busy,
  blockedReason,
  quiet,
  onChange,
}: {
  id: string;
  paid: boolean;
  method: string | null;
  paidAt: string | null;
  amount: number | string | null;
  busy: boolean;
  blockedReason?: string;
  // Leave out the "not paid yet" reminder, for when nothing is owed.
  quiet?: boolean;
  onChange: (paid: boolean, method?: string) => void;
}) {
  const [chosen, setChosen] = useState("cash");

  if (paid) {
    return (
      <div>
        <p className="field-label">Payment</p>
        <p className="flex items-center gap-2 font-semibold text-leaf">
          <Check size={18} aria-hidden="true" />
          Paid{amount != null ? ` ${formatINR(amount)}` : ""} by {method === "upi" ? "UPI" : paymentMethodLabel(method).toLowerCase()}
          {paidAt ? `, ${formatShortDate(paidAt)}` : ""}
        </p>
        <button type="button" disabled={busy} onClick={() => onChange(false)} className="mt-2 text-sm font-medium text-muted underline hover:text-ink">
          Mark as not paid
        </button>
      </div>
    );
  }

  return (
    <div>
      <label htmlFor={`pay-${id}`} className="field-label">
        Payment {!quiet && <span className="font-normal text-rani">(not paid yet)</span>}
      </label>
      {blockedReason ? (
        <p className="text-muted">{blockedReason}</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          <select id={`pay-${id}`} value={chosen} onChange={(e) => setChosen(e.target.value)} className="field w-auto min-w-[9.5rem] flex-1">
            {PAYMENT_METHODS.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
          <button type="button" disabled={busy} onClick={() => onChange(true, chosen)} className="btn bg-leaf text-cotton hover:bg-leaf-deep">
            {busy ? "Saving" : "Mark as paid"}
          </button>
        </div>
      )}
    </div>
  );
}

// A delete button that always asks once before it deletes anything.
export function DeleteControl({
  label,
  question,
  detail,
  confirmLabel,
  busy,
  onDelete,
}: {
  label: string;
  question: string;
  detail: string;
  confirmLabel: string;
  busy: boolean;
  onDelete: () => void;
}) {
  const [asking, setAsking] = useState(false);

  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} className="inline-flex items-center gap-1.5 text-sm font-medium text-rani underline-offset-2 hover:underline">
        <Trash2 size={16} aria-hidden="true" /> {label}
      </button>
    );
  }

  return (
    <div role="alertdialog" aria-label={question} className="rounded-md border border-rani/40 bg-rani/5 p-4">
      <p className="font-semibold">{question}</p>
      <p className="mt-1 text-sm text-muted">{detail}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={onDelete} className="btn bg-rani text-cotton hover:bg-arakku">
          {busy ? "Deleting" : confirmLabel}
        </button>
        <button type="button" disabled={busy} onClick={() => setAsking(false)} className="btn btn-outline">
          Keep it
        </button>
      </div>
    </div>
  );
}
