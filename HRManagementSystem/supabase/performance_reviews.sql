create table if not exists public.performance_reviews (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.profiles(id) on delete cascade,
  review_month text not null,
  score numeric not null default 0 check (score >= 0 and score <= 100),
  rating text,
  summary text,
  reviewer_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (employee_id, review_month)
);

alter table public.performance_reviews enable row level security;

create policy "Employees can read their own performance reviews"
on public.performance_reviews
for select
using (auth.uid() = employee_id);

create policy "Admins can manage performance reviews"
on public.performance_reviews
for all
using (
  exists (
    select 1
    from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'Admin'
  )
)
with check (
  exists (
    select 1
    from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'Admin'
  )
);
