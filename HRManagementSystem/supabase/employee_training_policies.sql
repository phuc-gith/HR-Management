alter table public.training_courses enable row level security;
alter table public.employee_training enable row level security;

create policy "Employees can read training courses"
on public.training_courses
for select
using (auth.role() = 'authenticated');

create policy "Employees can read their own training registrations"
on public.employee_training
for select
using (auth.uid() = employee_id);

create policy "Employees can request training registration"
on public.employee_training
for insert
with check (auth.uid() = employee_id);

create policy "Admins can read all training registrations"
on public.employee_training
for select
using (
  exists (
    select 1
    from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'Admin'
  )
);

create policy "Admins can manage training registrations"
on public.employee_training
for update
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
