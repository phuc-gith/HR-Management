alter table public.announcements enable row level security;
alter table public.tickets enable row level security;

create policy "Employees can read announcements"
on public.announcements
for select
using (auth.role() = 'authenticated');

create policy "Admins can publish announcements"
on public.announcements
for insert
with check (
  exists (
    select 1
    from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'Admin'
  )
);

create policy "Employees can create their own tickets"
on public.tickets
for insert
with check (auth.uid() = employee_id);

create policy "Employees can read their own tickets"
on public.tickets
for select
using (auth.uid() = employee_id);

create policy "Admins can read all tickets"
on public.tickets
for select
using (
  exists (
    select 1
    from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'Admin'
  )
);

create policy "Admins can update tickets"
on public.tickets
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
