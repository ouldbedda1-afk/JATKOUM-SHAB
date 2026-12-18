-- سجلّ محاولات الدخول الفاشلة إلى لوحة الإدارة (يملؤه _shared/adminAuth.ts من دوال الإدارة).
-- مغلق أمام المفتاح العام: RLS مفعّل بلا أي سياسة، فلا يصل إليه إلا مفتاح الخدمة داخل الدوال.
create table if not exists public.admin_login_attempts (
  id         bigint generated always as identity primary key,
  ip         text        not null,
  fn         text        not null,
  created_at timestamptz not null default now()
);

alter table public.admin_login_attempts enable row level security;

create index if not exists admin_login_attempts_ip_time_idx
  on public.admin_login_attempts (ip, created_at desc);
