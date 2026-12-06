from datetime import date, datetime, timedelta
from decimal import Decimal
from typing import Dict, List, Optional
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator


# ===== USER SCHEMAS =====

class UserRegister(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=100)
    name: str = Field(min_length=1, max_length=100)
    phone: Optional[str] = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict


class GoogleLogin(BaseModel):
    # The signed sign-in token Google hands to the browser.
    credential: str = Field(min_length=20, max_length=5000)


class UserOut(BaseModel):
    id: UUID
    email: EmailStr
    name: str
    phone: Optional[str] = None
    role: str


# ===== CART SCHEMAS =====

class CartItemAdd(BaseModel):
    product_id: UUID
    quantity: int = Field(ge=1, le=100, default=1)
    size: Optional[str] = None
    color: Optional[str] = None


class CartItemUpdate(BaseModel):
    quantity: int = Field(ge=1, le=100)


# ===== ORDER SCHEMAS =====

class ShippingAddress(BaseModel):
    full_name: str
    phone: str
    address_line1: str
    address_line2: Optional[str] = None
    city: str
    state: str
    pincode: str
    country: str = "India"


class OrderCreate(BaseModel):
    shipping_address: ShippingAddress
    notes: Optional[str] = None


# ===== ADMIN SCHEMAS =====

def _clean_options(values: Optional[List[str]]) -> Optional[List[str]]:
    """Trim sizes or colours, drop blanks and repeats, keep the order given."""
    if values is None:
        return None
    cleaned: List[str] = []
    for value in values:
        value = " ".join(str(value).split())
        if value and value.lower() not in [existing.lower() for existing in cleaned]:
            cleaned.append(value[:50])
    return cleaned or None


class ProductCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    price: Decimal = Field(gt=0, le=1000000)
    discount_price: Optional[Decimal] = Field(default=None, gt=0)
    category_id: Optional[int] = None
    sku: Optional[str] = Field(default=None, max_length=50)
    stock_quantity: int = Field(ge=0, le=100000, default=0)
    sizes: Optional[List[str]] = None
    colors: Optional[List[str]] = None
    images: Optional[List[str]] = None

    @field_validator("name")
    @classmethod
    def _clean_name(cls, value: str) -> str:
        value = " ".join(value.split())
        if not value:
            raise ValueError("Enter a product name")
        return value

    @field_validator("description", "sku")
    @classmethod
    def _blank_to_none(cls, value: Optional[str]) -> Optional[str]:
        value = (value or "").strip()
        return value or None

    @field_validator("sizes", "colors")
    @classmethod
    def _clean_lists(cls, value: Optional[List[str]]) -> Optional[List[str]]:
        return _clean_options(value)

    @model_validator(mode="after")
    def _sale_price_below_price(self):
        if self.discount_price is not None and self.discount_price >= self.price:
            raise ValueError("The sale price must be lower than the price")
        return self


class ProductUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    price: Optional[Decimal] = Field(default=None, gt=0, le=1000000)
    discount_price: Optional[Decimal] = Field(default=None, gt=0)
    category_id: Optional[int] = None
    stock_quantity: Optional[int] = None
    sizes: Optional[List[str]] = None
    colors: Optional[List[str]] = None
    images: Optional[List[str]] = None
    is_active: Optional[bool] = None

    @field_validator("name")
    @classmethod
    def _clean_name(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        value = " ".join(value.split())
        if not value:
            raise ValueError("Enter a product name")
        return value

    @field_validator("description")
    @classmethod
    def _blank_to_none(cls, value: Optional[str]) -> Optional[str]:
        value = (value or "").strip()
        return value or None

    @field_validator("sizes", "colors")
    @classmethod
    def _clean_lists(cls, value: Optional[List[str]]) -> Optional[List[str]]:
        return _clean_options(value)


class StockAdjustment(BaseModel):
    quantity_change: int = Field(description="Positive to add stock, negative to subtract")
    notes: Optional[str] = None

# ===== TAILORING BOOKING SCHEMAS =====

# Measurements (in inches) each service accepts. Keep in step with
# web/src/lib/tailoring.ts, which draws the form.
BOOKING_MEASUREMENTS = {
    "blouse_stitching": [
        "bust", "waist", "shoulder", "sleeve_length",
        "blouse_length", "armhole", "front_neck", "back_neck",
    ],
    "dress_stitching": [
        "bust", "waist", "hip", "shoulder",
        "sleeve_length", "top_length", "bottom_length",
    ],
    "alterations": [],
    "maggam_work": [],
    "saree_pico": [],
}

BOOKING_STATUSES = ["new", "confirmed", "in_progress", "ready", "collected", "cancelled"]


class BookingCreate(BaseModel):
    customer_name: str = Field(min_length=2, max_length=100)
    phone: str = Field(min_length=7, max_length=20, pattern=r"^\+?[0-9 ()-]+$")
    service: str
    quantity: int = Field(ge=1, le=50, default=1)
    measurements: Dict[str, float] = Field(default_factory=dict)
    measure_at_shop: bool = False
    notes: Optional[str] = Field(default=None, max_length=1000)
    needed_by: Optional[date] = None
    # Hidden field on the form. People never see it; spam bots fill it in.
    website: Optional[str] = Field(default=None, max_length=200)

    @field_validator("customer_name")
    @classmethod
    def _clean_name(cls, value: str) -> str:
        value = " ".join(value.split())
        if len(value) < 2:
            raise ValueError("Enter your name")
        return value

    @field_validator("phone")
    @classmethod
    def _clean_phone(cls, value: str) -> str:
        digits = "".join(ch for ch in value if ch.isdigit())
        if not 7 <= len(digits) <= 15:
            raise ValueError("Enter a valid phone number")
        return ("+" if value.strip().startswith("+") else "") + digits

    @field_validator("service")
    @classmethod
    def _known_service(cls, value: str) -> str:
        if value not in BOOKING_MEASUREMENTS:
            raise ValueError("Choose one of the listed services")
        return value

    @field_validator("notes")
    @classmethod
    def _clean_notes(cls, value: Optional[str]) -> Optional[str]:
        value = (value or "").strip()
        return value or None

    @field_validator("needed_by")
    @classmethod
    def _not_in_past(cls, value: Optional[date]) -> Optional[date]:
        # One day of slack, because customers and the server sit in different time zones.
        if value is not None and value < date.today() - timedelta(days=1):
            raise ValueError("Choose a date that has not passed")
        return value

    @model_validator(mode="after")
    def _check_measurements(self):
        allowed = BOOKING_MEASUREMENTS[self.service]
        for key, inches in self.measurements.items():
            if key not in allowed:
                raise ValueError(f"'{key}' is not a measurement for this service")
            if not 1 <= inches <= 100:
                raise ValueError("Measurements must be between 1 and 100 inches")
        return self


class BookingUpdate(BaseModel):
    status: Optional[str] = None
    shop_notes: Optional[str] = Field(default=None, max_length=1000)
    # What the shop charges for the work. Customers never see it.
    amount: Optional[Decimal] = Field(default=None, ge=0, le=1000000)

    @field_validator("status")
    @classmethod
    def _known_status(cls, value: Optional[str]) -> Optional[str]:
        if value is not None and value not in BOOKING_STATUSES:
            raise ValueError("Unknown status")
        return value


# ===== SHOP ORDER MANAGEMENT SCHEMAS =====

ORDER_STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"]


class OrderStatusUpdate(BaseModel):
    status: str

    @field_validator("status")
    @classmethod
    def _known_status(cls, value: str) -> str:
        if value not in ORDER_STATUSES:
            raise ValueError("Unknown status")
        return value


# ===== PAYMENT TRACKING SCHEMAS =====

PAYMENT_METHODS = ["cash", "upi", "card", "bank"]


class PaymentUpdate(BaseModel):
    """Mark an order or a booking as paid or not paid."""
    paid: bool
    method: Optional[str] = None

    @field_validator("method")
    @classmethod
    def _known_method(cls, value: Optional[str]) -> Optional[str]:
        if value is not None and value not in PAYMENT_METHODS:
            raise ValueError("Choose how it was paid")
        return value

    @model_validator(mode="after")
    def _method_when_paid(self):
        if self.paid and self.method is None:
            raise ValueError("Choose how it was paid")
        return self


# ===== ORDERS THE SHOP ENTERS BY HAND =====

class ShopOrderItem(BaseModel):
    product_id: UUID
    quantity: int = Field(ge=1, le=100)
    size: Optional[str] = Field(default=None, max_length=50)
    color: Optional[str] = Field(default=None, max_length=50)

    @field_validator("size", "color")
    @classmethod
    def _blank_to_none(cls, value: Optional[str]) -> Optional[str]:
        value = (value or "").strip()
        return value or None


class ShopOrderCreate(BaseModel):
    """An order taken by phone, on WhatsApp or over the counter."""
    customer_name: str = Field(min_length=2, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    address: Optional[str] = Field(default=None, max_length=500)
    items: List[ShopOrderItem] = Field(min_length=1, max_length=30)
    handed_over: bool = False
    paid: bool = False
    method: Optional[str] = None

    @field_validator("customer_name")
    @classmethod
    def _clean_name(cls, value: str) -> str:
        value = " ".join(value.split())
        if len(value) < 2:
            raise ValueError("Enter the customer's name")
        return value

    @field_validator("phone")
    @classmethod
    def _clean_phone(cls, value: Optional[str]) -> Optional[str]:
        value = (value or "").strip()
        if not value:
            return None
        digits = "".join(ch for ch in value if ch.isdigit())
        if not 7 <= len(digits) <= 15:
            raise ValueError("Enter a valid phone number, or leave it empty")
        return ("+" if value.startswith("+") else "") + digits

    @field_validator("address")
    @classmethod
    def _clean_address(cls, value: Optional[str]) -> Optional[str]:
        value = (value or "").strip()
        return value or None

    @field_validator("method")
    @classmethod
    def _known_method(cls, value: Optional[str]) -> Optional[str]:
        if value is not None and value not in PAYMENT_METHODS:
            raise ValueError("Choose how it was paid")
        return value

    @model_validator(mode="after")
    def _method_when_paid(self):
        if self.paid and self.method is None:
            raise ValueError("Choose how it was paid")
        return self
