import axios from "axios";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000",
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  discount_price: number | null;
  stock_quantity: number;
  images: string[] | null;
  sizes: string[] | null;
  colors: string[] | null;
  sku: string;
  category_name: string;
  category_slug: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
}

export interface CartItem {
  id: string;
  quantity: number;
  size: string | null;
  color: string | null;
  product_id: string;
  name: string;
  price: number;
  discount_price: number | null;
  unit_price: number;
  line_total: number;
}

export interface User {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: string;
}

export const getProducts = () =>
  api.get<{ count: number; products: Product[] }>("/products").then((r) => r.data);

export const getCategories = () =>
  api.get<{ categories: Category[] }>("/categories").then((r) => r.data);

export const getCart = () =>
  api.get<{ count: number; items: CartItem[]; subtotal: number }>("/cart").then((r) => r.data);

export const addToCart = (product_id: string, quantity: number, size?: string, color?: string) =>
  api.post("/cart/items", { product_id, quantity, size, color }).then((r) => r.data);

export const removeFromCart = (item_id: string) =>
  api.delete(`/cart/items/${item_id}`).then((r) => r.data);

export const login = (email: string, password: string) =>
  api.post<{ access_token: string; user: User }>("/auth/login", { email, password }).then((r) => r.data);

export const register = (email: string, password: string, name: string, phone?: string) =>
  api.post<{ access_token: string; user: User }>("/auth/register", { email, password, name, phone }).then((r) => r.data);

export const loginWithGoogle = (credential: string) =>
  api.post<{ access_token: string; user: User }>("/auth/google", { credential }).then((r) => r.data);

export const getAuthConfig = () =>
  api.get<{ google_client_id: string | null }>("/auth/config").then((r) => r.data);

// Order types
export interface OrderItem {
  product_name: string;
  quantity: number;
  size: string | null;
  color: string | null;
  price_at_purchase: number;
  line_total: number;
}

export interface Order {
  id: string;
  order_number: string;
  status: string;
  subtotal: number;
  total_amount: number;
  shipping_name: string;
  shipping_phone: string;
  shipping_address: string;
  shipping_city: string;
  shipping_state: string;
  shipping_pincode: string;
  payment_method: string;
  notes: string | null;
  created_at: string;
  items: OrderItem[];
}

export interface ShippingAddress {
  full_name: string;
  phone: string;
  address_line1: string;
  address_line2?: string;
  city: string;
  state: string;
  pincode: string;
  country?: string;
}

export interface PlaceOrderRequest {
  shipping_address: ShippingAddress;
  notes?: string;
}

export const placeOrder = (data: PlaceOrderRequest) =>
  api.post<{ message: string; order: Order }>("/orders", data).then((r) => r.data);

export const getOrder = (id: string) =>
  api.get<Order>(`/orders/${id}`).then((r) => r.data);

export const getOrders = () =>
  api.get<{ count: number; orders: Order[] }>("/orders").then((r) => r.data);

// Tailoring bookings
export interface BookingRequest {
  customer_name: string;
  phone: string;
  service: string;
  quantity: number;
  measurements: Record<string, number>;
  measure_at_shop: boolean;
  notes?: string;
  needed_by?: string;
  website?: string;
}

export interface Booking {
  id: string;
  booking_number: string;
  customer_name: string;
  phone: string;
  service: string;
  quantity: number;
  measurements: Record<string, number>;
  measure_at_shop: boolean;
  notes: string | null;
  needed_by: string | null;
  status: string;
  shop_notes: string | null;
  created_at: string;
  updated_at: string;
  amount: number | string | null;
  payment_status: "paid" | "unpaid";
  payment_method: string | null;
  paid_at: string | null;
}

export const createBooking = (data: BookingRequest) =>
  api
    .post<{ message: string; booking: { id: string; booking_number: string; service: string } }>("/bookings", data)
    .then((r) => r.data);

export const getAdminBookings = (status?: string, search?: string) =>
  api
    .get<{ count: number; counts: Record<string, number>; bookings: Booking[] }>("/admin/bookings", {
      params: { ...(status ? { status } : {}), ...(search ? { q: search } : {}) },
    })
    .then((r) => r.data);

export interface BookingStatus {
  booking_number: string;
  service: string;
  quantity: number;
  status: string;
  needed_by: string | null;
  created_at: string;
  updated_at: string;
}

export const getBookingStatus = (bookingNumber: string, phone: string) =>
  api
    .get<{ booking: BookingStatus }>("/bookings/status", {
      params: { booking_number: bookingNumber, phone },
    })
    .then((r) => r.data.booking);

export const updateBooking = (
  id: string,
  changes: { status?: string; shop_notes?: string; amount?: number | null },
) => api.patch<{ booking: Booking }>(`/admin/bookings/${id}`, changes).then((r) => r.data);

export const setBookingPayment = (id: string, paid: boolean, method?: string) =>
  api
    .patch<{ booking: Booking }>(`/admin/bookings/${id}/payment`, { paid, method: paid ? method : undefined })
    .then((r) => r.data);

export const deleteBooking = (id: string) => api.delete(`/admin/bookings/${id}`).then((r) => r.data);

// Product orders, as the shop sees them
export interface ShopOrderItem {
  id: string;
  name: string | null;
  sku: string | null;
  quantity: number;
  price_at_purchase: number;
  size: string | null;
  color: string | null;
}

export interface ShopOrder {
  id: string;
  order_number: string;
  total_amount: number;
  status: string;
  created_at: string;
  customer_name: string | null;
  customer_email: string | null;
  shipping_address: Partial<ShippingAddress> | null;
  items: ShopOrderItem[];
  payment_status: "paid" | "unpaid";
  payment_method: string | null;
  paid_at: string | null;
  source: "website" | "shop";
}

export const getAdminOrders = (status?: string, search?: string) =>
  api
    .get<{ count: number; counts: Record<string, number>; orders: ShopOrder[] }>("/admin/orders", {
      params: { ...(status ? { status } : {}), ...(search ? { q: search } : {}) },
    })
    .then((r) => r.data);

export const updateOrderStatus = (id: string, status: string) =>
  api.patch<{ order: ShopOrder }>(`/admin/orders/${id}`, { status }).then((r) => r.data);

export const setOrderPayment = (id: string, paid: boolean, method?: string) =>
  api
    .patch<{ order: ShopOrder }>(`/admin/orders/${id}/payment`, { paid, method: paid ? method : undefined })
    .then((r) => r.data);

export const deleteOrder = (id: string) => api.delete(`/admin/orders/${id}`).then((r) => r.data);

export interface ShopOrderRequest {
  customer_name: string;
  phone?: string;
  address?: string;
  items: { product_id: string; quantity: number; size?: string; color?: string }[];
  handed_over: boolean;
  paid: boolean;
  method?: string;
}

export const createShopOrder = (data: ShopOrderRequest) =>
  api.post<{ order: ShopOrder }>("/admin/orders", data).then((r) => r.data);

// Money the shop has marked as received
export interface ReceivedPayment {
  kind: "order" | "booking";
  id: string;
  number: string;
  customer_name: string | null;
  amount: number | string;
  method: string | null;
  paid_at: string;
}

export interface PaymentsOverview {
  today: { total: number | string; payments: number };
  month: { total: number | string; payments: number };
  by_method: { method: string | null; total: number | string; payments: number }[];
  to_collect: { total: number | string; orders: number; bookings: number };
  recent: ReceivedPayment[];
}

export const getPayments = () => api.get<PaymentsOverview>("/admin/payments").then((r) => r.data);

// Products, as the shop manages them
export interface ShopProduct extends Product {
  is_active: boolean;
  category_id: number | null;
}

export interface ProductDetails {
  name: string;
  description: string | null;
  price: number;
  discount_price: number | null;
  category_id: number | null;
  sizes: string[];
  colors: string[];
}

export const getAdminProducts = () =>
  api.get<{ count: number; products: ShopProduct[] }>("/admin/products").then((r) => r.data);

export const createProduct = (data: ProductDetails & { sku?: string; stock_quantity: number }) =>
  api.post("/admin/products", data).then((r) => r.data);

export const updateProduct = (id: string, changes: Partial<ProductDetails> & { is_active?: boolean }) =>
  api.put(`/admin/products/${id}`, changes).then((r) => r.data);

export const deleteProduct = (id: string) => api.delete(`/admin/products/${id}`).then((r) => r.data);

export const adjustStock = (id: string, quantityChange: number, notes?: string) =>
  api
    .post<{ new_quantity: number }>(`/admin/products/${id}/adjust-stock`, {
      quantity_change: quantityChange,
      notes: notes || undefined,
    })
    .then((r) => r.data);

// Turns a FastAPI error into one sentence a customer can read.
export function apiErrorMessage(err: unknown, fallback: string): string {
  const detail = (err as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0] as { msg?: string };
    if (typeof first?.msg === "string") return first.msg.replace(/^Value error, /, "");
  }
  return fallback;
}

export default api;
