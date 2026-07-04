alter table public.contracts
add column if not exists contract_number text,
add column if not exists signed_date date,
add column if not exists start_date date,
add column if not exists end_date date,
add column if not exists work_location text,
add column if not exists working_hours text,
add column if not exists probation_terms text,
add column if not exists insurance_terms text,
add column if not exists termination_terms text,
add column if not exists notes text;

alter table public.contracts enable row level security;

create policy "Employees can read their own contracts"
on public.contracts
for select
using (auth.uid() = employee_id);

create policy "Admins can read all contracts"
on public.contracts
for select
using (
  exists (
    select 1
    from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'Admin'
  )
);

create policy "Admins can manage contracts"
on public.contracts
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
