alter table public.candidates
add column if not exists employee_id uuid references public.profiles(id) on delete set null,
add column if not exists candidate_type text default 'External',
add column if not exists internal_note text;

alter table public.candidates enable row level security;
alter table public.promotions enable row level security;

create policy "Employees can create internal applications"
on public.candidates
for insert
with check (auth.uid() = employee_id);

create policy "Employees can read their own internal applications"
on public.candidates
for select
using (auth.uid() = employee_id);

create policy "Employees can read their own promotions"
on public.promotions
for select
using (auth.uid() = employee_id);

create policy "Admins can read all candidates"
on public.candidates
for select
using (
  exists (
    select 1
    from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'Admin'
  )
);

create policy "Admins can manage candidates"
on public.candidates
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

create policy "Admins can manage promotions"
on public.promotions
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
