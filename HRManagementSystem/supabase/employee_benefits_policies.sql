alter table public.benefits enable row level security;
alter table public.employee_benefits enable row level security;

create policy "Employees can read benefit catalog"
on public.benefits
for select
using (auth.role() = 'authenticated');

create policy "Employees can read their own applied benefits"
on public.employee_benefits
for select
using (auth.uid() = employee_id);

create policy "Admins can read all employee benefits"
on public.employee_benefits
for select
using (
  exists (
    select 1
    from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'Admin'
  )
);

create policy "Admins can assign employee benefits"
on public.employee_benefits
for insert
with check (
  exists (
    select 1
    from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'Admin'
  )
);

create policy "Admins can remove employee benefits"
on public.employee_benefits
for delete
using (
  exists (
    select 1
    from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'Admin'
  )
);
