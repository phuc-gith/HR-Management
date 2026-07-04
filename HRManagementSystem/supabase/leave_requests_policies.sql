alter table public.leave_requests enable row level security;

create policy "Employees can create their own leave requests"
on public.leave_requests
for insert
with check (auth.uid() = employee_id);

create policy "Employees can read their own leave requests"
on public.leave_requests
for select
using (auth.uid() = employee_id);

create policy "Admins can read all leave requests"
on public.leave_requests
for select
using (
  exists (
    select 1
    from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'Admin'
  )
);

create policy "Admins can update leave request status"
on public.leave_requests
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
