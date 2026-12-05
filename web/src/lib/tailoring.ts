// The tailoring services customers can book, and what the form asks for each.
// To change a name, a description or a measurement, edit this file. If you add
// or remove a service or a measurement, make the same change in
// backend/app/schemas.py (BOOKING_MEASUREMENTS) and the database check.

export interface MeasurementField {
  key: string;
  label: string;
  hint?: string;
}

export interface TailoringService {
  id: string;
  name: string;
  detail: string;
  measurements: MeasurementField[];
  // The free-text box: its label, and whether the customer must fill it in.
  notesLabel: string;
  notesPlaceholder: string;
  notesRequired: boolean;
}

export const TAILORING_SERVICES: TailoringService[] = [
  {
    id: "blouse_stitching",
    name: "Blouse stitching",
    detail: "A new blouse made to your measurements",
    measurements: [
      { key: "bust", label: "Bust", hint: "Around the fullest part" },
      { key: "waist", label: "Waist", hint: "Where the blouse ends" },
      { key: "shoulder", label: "Shoulder", hint: "Shoulder edge to shoulder edge" },
      { key: "sleeve_length", label: "Sleeve length" },
      { key: "blouse_length", label: "Blouse length", hint: "Shoulder to bottom edge" },
      { key: "armhole", label: "Armhole", hint: "Around the arm at the shoulder" },
      { key: "front_neck", label: "Front neck depth" },
      { key: "back_neck", label: "Back neck depth" },
    ],
    notesLabel: "Style details",
    notesPlaceholder: "Neck shape, sleeve style, lining, hooks or zip",
    notesRequired: false,
  },
  {
    id: "dress_stitching",
    name: "Dress or salwar stitching",
    detail: "A dress, kurta or salwar suit made to your measurements",
    measurements: [
      { key: "bust", label: "Bust", hint: "Around the fullest part" },
      { key: "waist", label: "Waist" },
      { key: "hip", label: "Hip", hint: "Around the fullest part" },
      { key: "shoulder", label: "Shoulder", hint: "Shoulder edge to shoulder edge" },
      { key: "sleeve_length", label: "Sleeve length" },
      { key: "top_length", label: "Top length", hint: "Shoulder to hem" },
      { key: "bottom_length", label: "Bottom length", hint: "Waist to ankle" },
    ],
    notesLabel: "Style details",
    notesPlaceholder: "What you want stitched, neck shape, sleeve style, lining",
    notesRequired: false,
  },
  {
    id: "alterations",
    name: "Alterations",
    detail: "Fitting and length changes to clothes you already have",
    measurements: [],
    notesLabel: "What should be changed",
    notesPlaceholder: "For example: kurta, take in 1 inch at the waist and shorten the sleeves",
    notesRequired: true,
  },
  {
    id: "maggam_work",
    name: "Maggam work",
    detail: "Hand embroidery on a blouse or dress",
    measurements: [],
    notesLabel: "Describe the design you want",
    notesPlaceholder: "Where the work goes (neck, sleeves, back), how heavy, colours",
    notesRequired: true,
  },
  {
    id: "saree_pico",
    name: "Saree pico",
    detail: "Edge finishing for your sarees",
    measurements: [],
    notesLabel: "Anything we should know",
    notesPlaceholder: "Thread colour, or anything else",
    notesRequired: false,
  },
];

export function findService(id: string): TailoringService | undefined {
  return TAILORING_SERVICES.find((service) => service.id === id);
}

export const BOOKING_STATUSES = [
  { id: "new", label: "New" },
  { id: "confirmed", label: "Confirmed" },
  { id: "in_progress", label: "In progress" },
  { id: "ready", label: "Ready for pickup" },
  { id: "collected", label: "Collected" },
  { id: "cancelled", label: "Cancelled" },
] as const;

export function statusLabel(id: string): string {
  return BOOKING_STATUSES.find((status) => status.id === id)?.label ?? id;
}

// What each status means, in the customer's words. Shown on the status page.
export const STATUS_FOR_CUSTOMERS: Record<string, { title: string; detail: string }> = {
  new: {
    title: "Booking received",
    detail: "The shop has your details. Bring your fabric or garment to the shop and give your booking number.",
  },
  confirmed: {
    title: "Confirmed",
    detail: "The shop has confirmed your booking.",
  },
  in_progress: {
    title: "Being worked on",
    detail: "Your order is with the tailors now.",
  },
  ready: {
    title: "Ready for pickup",
    detail: "Your order is ready. You can collect it from the shop.",
  },
  collected: {
    title: "Collected",
    detail: "This order has been collected.",
  },
  cancelled: {
    title: "Cancelled",
    detail: "This booking was cancelled. Contact the shop if that is not right.",
  },
};
