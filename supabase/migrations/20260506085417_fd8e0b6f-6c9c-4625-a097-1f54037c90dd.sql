create table public.manual_payment_methods (
  id uuid primary key default gen_random_uuid(),
  method_type proof_payment_method not null,
  display_name_ar text not null,
  display_name_en text not null,
  account_identifier text not null,
  account_holder_name text,
  bank_name text,
  instructions_ar text,
  instructions_en text,
  icon_url text,
  is_active boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.manual_payment_methods enable row level security;

create policy "Anyone can view active payment methods"
  on public.manual_payment_methods for select
  using (is_active = true);

create policy "Admins manage payment methods"
  on public.manual_payment_methods for all
  to authenticated
  using (has_role(auth.uid(), 'admin'::app_role))
  with check (has_role(auth.uid(), 'admin'::app_role));

create trigger trg_manual_payment_methods_updated_at
  before update on public.manual_payment_methods
  for each row execute function update_updated_at();

create index idx_manual_payment_methods_active on public.manual_payment_methods(is_active, position);