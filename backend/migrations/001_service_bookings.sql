-- Tailoring bookings made from the website's "Book tailoring" form.
-- Also turns on row level security for every table: the FastAPI backend
-- connects as the postgres role (which bypasses RLS), while Supabase's public
-- Data API roles (anon, authenticated) get no access to customer data.

create table if not exists service_bookings (
    id uuid primary key default gen_random_uuid(),
    booking_number text unique not null,
    customer_name text not null,
    phone text not null,
    service text not null check (service in (
        'blouse_stitching', 'dress_stitching', 'alterations', 'maggam_work', 'saree_pico'
    )),
    quantity integer not null default 1 check (quantity between 1 and 50),
    measurements jsonb not null default '{}'::jsonb,
    measure_at_shop boolean not null default false,
    notes text,
    needed_by date,
    status text not null default 'new' check (status in (
        'new', 'confirmed', 'in_progress', 'ready', 'collected', 'cancelled'
    )),
    shop_notes text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create index if not exists service_bookings_status_created_idx
    on service_bookings (status, created_at desc);
create index if not exists service_bookings_phone_idx
    on service_bookings (phone);

alter table service_bookings enable row level security;
alter table users enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table cart_items enable row level security;
alter table inventory_logs enable row level security;
alter table products enable row level security;
alter table categories enable row level security;
