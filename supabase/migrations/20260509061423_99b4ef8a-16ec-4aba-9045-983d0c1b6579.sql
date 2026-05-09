create table if not exists public.admin_notifications (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  severity text not null default 'warning',
  title text not null,
  message text,
  metadata jsonb default '{}'::jsonb,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_notifications_created on public.admin_notifications(created_at desc);
create index if not exists idx_admin_notifications_read on public.admin_notifications(read);

alter table public.admin_notifications enable row level security;

create policy "Admins can read alerts"
  on public.admin_notifications for select
  to authenticated
  using (public.has_role(auth.uid(), 'admin'));

create policy "Admins can update alerts"
  on public.admin_notifications for update
  to authenticated
  using (public.has_role(auth.uid(), 'admin'));

create policy "Admins can delete alerts"
  on public.admin_notifications for delete
  to authenticated
  using (public.has_role(auth.uid(), 'admin'));

create policy "System can insert alerts"
  on public.admin_notifications for insert
  to anon, authenticated, service_role
  with check (true);