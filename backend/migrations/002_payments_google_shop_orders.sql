-- Payment tracking for orders and tailoring bookings, orders the shop enters
-- by hand, and Google sign-in for customers. Safe to run more than once.

alter table orders add column if not exists payment_status text not null default 'unpaid';
alter table orders add column if not exists payment_method text;
alter table orders add column if not exists paid_at timestamptz;
alter table orders add column if not exists source text not null default 'website';

alter table service_bookings add column if not exists amount numeric(10, 2);
alter table service_bookings add column if not exists payment_status text not null default 'unpaid';
alter table service_bookings add column if not exists payment_method text;
alter table service_bookings add column if not exists paid_at timestamptz;

alter table users add column if not exists google_sub text;

do $$
begin
    if not exists (select 1 from pg_constraint where conname = 'orders_payment_status_check') then
        alter table orders add constraint orders_payment_status_check
            check (payment_status in ('unpaid', 'paid'));
    end if;
    if not exists (select 1 from pg_constraint where conname = 'orders_payment_method_check') then
        alter table orders add constraint orders_payment_method_check
            check (payment_method is null or payment_method in ('cash', 'upi', 'card', 'bank'));
    end if;
    if not exists (select 1 from pg_constraint where conname = 'orders_source_check') then
        alter table orders add constraint orders_source_check
            check (source in ('website', 'shop'));
    end if;
    if not exists (select 1 from pg_constraint where conname = 'service_bookings_payment_status_check') then
        alter table service_bookings add constraint service_bookings_payment_status_check
            check (payment_status in ('unpaid', 'paid'));
    end if;
    if not exists (select 1 from pg_constraint where conname = 'service_bookings_payment_method_check') then
        alter table service_bookings add constraint service_bookings_payment_method_check
            check (payment_method is null or payment_method in ('cash', 'upi', 'card', 'bank'));
    end if;
    if not exists (select 1 from pg_constraint where conname = 'service_bookings_amount_check') then
        alter table service_bookings add constraint service_bookings_amount_check
            check (amount is null or (amount >= 0 and amount <= 1000000));
    end if;
end $$;

create unique index if not exists users_google_sub_key on users (google_sub) where google_sub is not null;
create index if not exists orders_paid_at_idx on orders (paid_at) where paid_at is not null;
create index if not exists service_bookings_paid_at_idx on service_bookings (paid_at) where paid_at is not null;
