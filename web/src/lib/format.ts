// Prices arrive from the API as numbers, but Postgres numerics can also come
// through as strings, so convert before formatting.
export function formatINR(value: number | string | null | undefined): string {
  const amount = Number(value ?? 0);
  return `₹${(Number.isFinite(amount) ? amount : 0).toLocaleString("en-IN")}`;
}

// Colours for each category: a pale tint for image placeholders and a strong
// body-and-border pair for the category tiles, like a saree and its border.
export interface CategoryColors {
  tint: string;
  body: string;
  border: string;
  text: string;
}

const CATEGORY_COLORS: Record<string, CategoryColors> = {
  sarees: { tint: "#f6e4e2", body: "#7a1f2b", border: "#0f4a3c", text: "#fffdf9" },
  lehengas: { tint: "#f8e3ec", body: "#a8124a", border: "#e2a72e", text: "#fffdf9" },
  kurtas: { tint: "#e1eee8", body: "#0f4a3c", border: "#e2a72e", text: "#fffdf9" },
  "salwar-suits": { tint: "#fbefd3", body: "#e2a72e", border: "#7a1f2b", text: "#2a1a1c" },
  accessories: { tint: "#e5e8f3", body: "#2c3a7a", border: "#c9a227", text: "#fffdf9" },
};

const DEFAULT_COLORS: CategoryColors = {
  tint: "#f1ebe4",
  body: "#2a1a1c",
  border: "#c9a227",
  text: "#fffdf9",
};

export function categoryColors(slug: string | null | undefined): CategoryColors {
  return (slug && CATEGORY_COLORS[slug]) || DEFAULT_COLORS;
}

// "5 Dec 2026". A plain date (YYYY-MM-DD) has no time zone, so read it as a local day.
export function formatShortDate(value: string | null | undefined): string {
  if (!value) return "";
  const date = value.length === 10 ? new Date(`${value}T00:00:00`) : new Date(value);
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

// A link that opens WhatsApp with a message ready to send. WhatsApp needs the
// country code, so ten-digit numbers are treated as Indian.
export function whatsappLink(phone: string, message: string): string {
  const digits = phone.replace(/\D/g, "");
  const full = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${full}?text=${encodeURIComponent(message)}`;
}

// Motifs are drawn in gold on dark silk, and in the border colour on light silk.
export function motifColor(colors: CategoryColors): string {
  return colors.text === "#fffdf9" ? "#ecc96a" : colors.border;
}

// How a payment was made, in the words the shop uses.
export const PAYMENT_METHODS = [
  { id: "cash", label: "Cash" },
  { id: "upi", label: "UPI" },
  { id: "card", label: "Card" },
  { id: "bank", label: "Bank transfer" },
] as const;

export function paymentMethodLabel(id: string | null | undefined): string {
  return PAYMENT_METHODS.find((method) => method.id === id)?.label ?? "Other";
}
