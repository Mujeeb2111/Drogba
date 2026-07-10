-- Profiles
create table if not exists profiles (
  id uuid primary key,
  email text unique,
  created_at timestamptz default now()
);

-- Email OTPs
create table if not exists email_otps (
  id bigserial primary key,
  email text not null,
  code text not null,
  password_plain text not null,
  expires_at timestamptz not null,
  created_at timestamptz default now()
);
create index if not exists idx_emailotps_email on email_otps(email);

-- Wallets
create table if not exists wallets (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  balance numeric default 0,
  account_number text,
  bank_name text,
  created_at timestamptz default now()
);
create unique index if not exists idx_wallet_user on wallets(user_id);

-- Transactions
create table if not exists transactions (
  id bigserial primary key,
  user_id uuid references auth.users(id) on delete set null,
  amount numeric not null,
  type text,
  reason text,
  profit numeric,
  reference text,
  meta jsonb,
  created_at timestamptz default now()
);
create index if not exists idx_transactions_user on transactions(user_id);

-- OTP rentals
create table if not exists otp_rentals (
  id bigserial primary key,
  user_id uuid references auth.users(id) on delete set null,
  country text,
  app text,
  price numeric,
  number text,
  code text,
  expires_at timestamptz,
  created_at timestamptz default now()
);
create index if not exists idx_otp_rentals_user on otp_rentals(user_id);

-- Pricing tiers
create table if not exists pricing_tiers (
  id bigserial primary key,
  amount numeric not null,
  label text,
  created_at timestamptz default now()
);

insert into pricing_tiers(amount, label)
select * from (values (5000, '₦5,000'), (10000, '₦10,000'), (15000, '₦15,000')) as v(amount,label)
where not exists (select 1 from pricing_tiers);