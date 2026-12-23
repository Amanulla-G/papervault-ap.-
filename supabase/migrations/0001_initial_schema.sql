-- PAPERVAULT — Initial PostgreSQL Schema & Row Level Security (Supabase)
-- Run in Supabase Dashboard -> SQL Editor (or via `supabase db push`).
-- Covers: Users (auth.users), User Profiles, Education Categories,
-- Universities & Boards, Courses, Branches, Subjects, Question Papers,
-- Paper Submissions, Verification Records, Reports, Subscription Plans,
-- User Subscriptions, Payment Records, and Advertisement Settings.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. User Profiles & Roles (linked to Supabase auth.users)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  role text not null default 'student' check (role in ('student', 'admin')),
  institution_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Always update updated_at timestamps safely
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Helper: check if the current authenticated user is an admin in public.profiles
-- Uses SECURITY DEFINER with fixed search_path so RLS policies cannot recurse.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- Automatically create a student profile when a new user signs up with email auth.
-- Never trusts role claims from client-supplied user_metadata.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), ''),
    'student'
  )
  on conflict (id) do update
    set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Block non-service-role clients from escalating their own role to 'admin'
create or replace function public.prevent_role_escalation()
returns trigger
language plpgsql
as $$
begin
  if new.role is distinct from old.role then
    if current_setting('request.jwt.claim.role', true) is distinct from 'service_role' then
      raise exception 'Only service-role administrators can change user roles.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_prevent_role_escalation on public.profiles;
create trigger trg_profiles_prevent_role_escalation
  before update on public.profiles
  for each row execute function public.prevent_role_escalation();

-- ---------------------------------------------------------------------------
-- 2. Academic Taxonomy Tables
-- ---------------------------------------------------------------------------
create table if not exists public.education_categories (
  id text primary key, -- school, intermediate, degree, engineering, diploma, postgraduate
  title text not null,
  short_label text not null,
  description text,
  display_order smallint not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.universities_boards (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique,
  short_name text not null,
  state_code text not null default 'AP',
  board_type text not null check (board_type in ('school_board', 'inter_board', 'university', 'diploma_board', 'other')),
  official_website text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  category_id text not null references public.education_categories(id) on delete restrict,
  code text not null,
  name text not null,
  created_at timestamptz not null default now(),
  unique (category_id, code)
);

create table if not exists public.branches (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  code text not null,
  name text not null,
  created_at timestamptz not null default now(),
  unique (course_id, code)
);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid references public.branches(id) on delete set null,
  category_id text not null references public.education_categories(id) on delete restrict,
  subject_code text not null,
  subject_name text not null,
  regulation text,
  semester_label text,
  created_at timestamptz not null default now(),
  unique (category_id, subject_code, regulation)
);

-- ---------------------------------------------------------------------------
-- 3. Approved Question Papers (Public metadata; PDFs live in papervault-approved)
-- ---------------------------------------------------------------------------
create table if not exists public.question_papers (
  id uuid primary key default gen_random_uuid(),
  paper_code text not null unique,
  title text not null,
  category_id text not null references public.education_categories(id) on delete restrict,
  board_id uuid references public.universities_boards(id) on delete set null,
  board_name text not null,
  course_id uuid references public.courses(id) on delete set null,
  course_name text not null,
  branch_id uuid references public.branches(id) on delete set null,
  branch_name text not null,
  subject_id uuid references public.subjects(id) on delete set null,
  subject_name text not null,
  subject_code text not null,
  semester_label text not null,
  regulation text not null,
  exam_year smallint not null check (exam_year between 1990 and 2100),
  exam_type text not null check (exam_type in ('Regular', 'Supplementary', 'Public Exam', 'Pre-Public', 'Summative', 'Half-Yearly', 'Annual')),
  document_kind text not null default 'Previous-Year Paper'
    check (document_kind in ('Previous-Year Paper', 'Model Paper', 'Question Bank')),
  language text not null default 'English',
  source_url text,
  source_info text not null,
  -- Separate approved-paper storage reference
  storage_bucket text not null default 'papervault-approved'
    check (storage_bucket = 'papervault-approved'),
  storage_path text not null unique,
  file_sha256 char(64) not null unique check (file_sha256 ~ '^[0-9a-f]{64}$'),
  file_size_bytes bigint not null check (file_size_bytes > 0 and file_size_bytes <= 15728640),
  verification_status text not null default 'approved'
    check (verification_status in ('approved', 'archived', 'taken_down')),
  publishing_permission boolean not null default false,
  is_download_authorized boolean not null default false,
  approved_by uuid references public.profiles(id) on delete set null,
  approved_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Prevent any row from being publicly approved without publishing permission
  check (verification_status <> 'approved' or publishing_permission = true)
);

drop trigger if exists trg_question_papers_updated_at on public.question_papers;
create trigger trg_question_papers_updated_at
  before update on public.question_papers
  for each row execute function public.set_updated_at();

create index if not exists idx_question_papers_browse
  on public.question_papers (category_id, board_name, exam_year desc)
  where verification_status = 'approved' and publishing_permission = true;

create index if not exists idx_question_papers_subject_code
  on public.question_papers (lower(subject_code));

-- ---------------------------------------------------------------------------
-- 4. Student Paper Submissions (Private files in papervault-pending)
-- ---------------------------------------------------------------------------
create table if not exists public.paper_submissions (
  id uuid primary key default gen_random_uuid(),
  reference_id text not null unique,
  submitter_id uuid not null references public.profiles(id) on delete cascade,
  student_name text,
  contact_email text not null,
  category_id text not null references public.education_categories(id) on delete restrict,
  board_name text not null,
  course_name text not null,
  branch_name text not null,
  semester_label text not null,
  subject_name text not null,
  subject_code text not null,
  exam_year smallint not null check (exam_year between 1990 and 2100),
  regulation text not null,
  exam_type text not null check (exam_type in ('Regular', 'Supplementary', 'Public Exam', 'Pre-Public', 'Summative', 'Half-Yearly', 'Annual')),
  document_kind text not null default 'Previous-Year Paper'
    check (document_kind in ('Previous-Year Paper', 'Model Paper', 'Question Bank')),
  source_url text not null check (source_url ~* '^https?://'),
  permission_confirmed boolean not null default false check (permission_confirmed = true),
  -- File metadata & SHA-256 duplicate fingerprint
  storage_bucket text not null default 'papervault-pending'
    check (storage_bucket = 'papervault-pending'),
  pending_storage_path text not null unique,
  original_filename text not null,
  mime_type text not null default 'application/pdf' check (mime_type = 'application/pdf'),
  file_size_bytes bigint not null check (file_size_bytes > 0 and file_size_bytes <= 15728640),
  file_sha256 char(64) not null check (file_sha256 ~ '^[0-9a-f]{64}$'),
  duplicate_of_paper_id uuid references public.question_papers(id) on delete set null,
  duplicate_of_submission_id uuid references public.paper_submissions(id) on delete set null,
  status text not null default 'PENDING' check (status in ('PENDING', 'APPROVED', 'REJECTED')),
  published_paper_id uuid references public.question_papers(id) on delete set null,
  review_note text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_paper_submissions_updated_at on public.paper_submissions;
create trigger trg_paper_submissions_updated_at
  before update on public.paper_submissions
  for each row execute function public.set_updated_at();

create index if not exists idx_submissions_sha256
  on public.paper_submissions (file_sha256);

create index if not exists idx_submissions_status_created
  on public.paper_submissions (status, created_at desc);

create index if not exists idx_submissions_submitter
  on public.paper_submissions (submitter_id, created_at desc);

-- Prevent duplicate active submissions with identical PDF SHA-256 hash
create unique index if not exists idx_submissions_unique_active_sha256
  on public.paper_submissions (file_sha256)
  where status in ('PENDING', 'APPROVED');

-- ---------------------------------------------------------------------------
-- 5. Admin Verification Audit Records (8-Point Checklist)
-- ---------------------------------------------------------------------------
create table if not exists public.verification_records (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.paper_submissions(id) on delete cascade,
  paper_id uuid references public.question_papers(id) on delete set null,
  admin_id uuid not null references public.profiles(id) on delete restrict,
  decision text not null check (decision in ('APPROVED', 'REJECTED')),
  document_kind text not null check (document_kind in ('Previous-Year Paper', 'Model Paper', 'Question Bank')),
  publishing_permission_granted boolean not null default false,
  download_authorized boolean not null default false,
  -- Stores all 8 mandatory verification checklist answers
  checklist jsonb not null default '{}'::jsonb,
  review_note text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 6. Reports & Copyright Complaints
-- ---------------------------------------------------------------------------
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reference_id text not null unique,
  paper_id uuid references public.question_papers(id) on delete set null,
  paper_code text not null,
  report_type text not null default 'incorrect_paper'
    check (report_type in ('incorrect_paper', 'copyright_complaint', 'broken_file', 'other')),
  reporter_id uuid references public.profiles(id) on delete set null,
  reporter_name text,
  reporter_email text,
  organization text,
  reason text not null,
  details text,
  source_reference text,
  status text not null default 'Open'
    check (status in ('Open', 'Under Review', 'Takedown Logged', 'Resolved', 'Dismissed')),
  handled_by uuid references public.profiles(id) on delete set null,
  handled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_reports_updated_at on public.reports;
create trigger trg_reports_updated_at
  before update on public.reports
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 7. Subscriptions, Payments & Advertisement Settings
-- ---------------------------------------------------------------------------
create table if not exists public.subscription_plans (
  id text primary key,
  name text not null,
  price_inr numeric(10, 2) not null default 0 check (price_inr >= 0),
  billing_cycle text not null check (billing_cycle in ('free', 'monthly', 'semester', 'annual')),
  features_summary text not null,
  ad_free boolean not null default false,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_id text not null references public.subscription_plans(id) on delete restrict,
  status text not null default 'active'
    check (status in ('active', 'past_due', 'canceled', 'expired')),
  started_at timestamptz not null default now(),
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.payment_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  subscription_id uuid references public.user_subscriptions(id) on delete set null,
  provider text not null, -- e.g., razorpay, stripe (configured server-side only)
  provider_payment_id text unique,
  amount_inr numeric(10, 2) not null check (amount_inr >= 0),
  currency char(3) not null default 'INR',
  status text not null check (status in ('pending', 'succeeded', 'failed', 'refunded')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.advertisement_settings (
  id text primary key default 'global',
  global_ads_enabled boolean not null default false,
  browse_banner_enabled boolean not null default false,
  details_sidebar_enabled boolean not null default false,
  home_sponsor_enabled boolean not null default false,
  ad_free_for_subscribers boolean not null default true,
  max_ads_per_page smallint not null default 1 check (max_ads_per_page between 0 and 3),
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 8. Row Level Security (RLS) — Deny by Default
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.education_categories enable row level security;
alter table public.universities_boards enable row level security;
alter table public.courses enable row level security;
alter table public.branches enable row level security;
alter table public.subjects enable row level security;
alter table public.question_papers enable row level security;
alter table public.paper_submissions enable row level security;
alter table public.verification_records enable row level security;
alter table public.reports enable row level security;
alter table public.subscription_plans enable row level security;
alter table public.user_subscriptions enable row level security;
alter table public.payment_records enable row level security;
alter table public.advertisement_settings enable row level security;

-- Profiles: users read/update own profile; admins read all
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id and role = (select role from public.profiles where id = auth.uid()));

-- Taxonomy: public read, admin write
create policy "categories_public_read" on public.education_categories for select using (true);
create policy "categories_admin_write" on public.education_categories for all using (public.is_admin()) with check (public.is_admin());

create policy "boards_public_read" on public.universities_boards for select using (true);
create policy "boards_admin_write" on public.universities_boards for all using (public.is_admin()) with check (public.is_admin());

create policy "courses_public_read" on public.courses for select using (true);
create policy "courses_admin_write" on public.courses for all using (public.is_admin()) with check (public.is_admin());

create policy "branches_public_read" on public.branches for select using (true);
create policy "branches_admin_write" on public.branches for all using (public.is_admin()) with check (public.is_admin());

create policy "subjects_public_read" on public.subjects for select using (true);
create policy "subjects_admin_write" on public.subjects for all using (public.is_admin()) with check (public.is_admin());

-- Question Papers: public can ONLY read approved papers with publishing_permission = true
create policy "papers_public_read_approved"
  on public.question_papers for select
  using (
    (verification_status = 'approved' and publishing_permission = true)
    or public.is_admin()
  );

create policy "papers_admin_manage"
  on public.question_papers for all
  using (public.is_admin())
  with check (public.is_admin());

-- Paper Submissions: students see ONLY their own submissions; INSERT forced to PENDING
create policy "submissions_select_own_or_admin"
  on public.paper_submissions for select
  using (auth.uid() = submitter_id or public.is_admin());

create policy "submissions_insert_own_pending_only"
  on public.paper_submissions for insert
  with check (
    auth.uid() = submitter_id
    and status = 'PENDING'
    and reviewed_by is null
    and reviewed_at is null
    and published_paper_id is null
    and permission_confirmed = true
  );

-- Only admins may approve/reject or modify submission status
create policy "submissions_admin_update"
  on public.paper_submissions for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "submissions_admin_delete"
  on public.paper_submissions for delete
  using (public.is_admin());

-- Verification Records: admin-only audit log
create policy "verification_admin_only"
  on public.verification_records for all
  using (public.is_admin())
  with check (public.is_admin());

-- Reports: signed-in users can read their own; anyone signed in can insert; admins manage all
create policy "reports_insert_authenticated"
  on public.reports for insert
  with check (auth.uid() is not null and (reporter_id is null or reporter_id = auth.uid()));

create policy "reports_select_own_or_admin"
  on public.reports for select
  using (reporter_id = auth.uid() or public.is_admin());

create policy "reports_admin_update"
  on public.reports for update
  using (public.is_admin())
  with check (public.is_admin());

-- Subscriptions & Payments
create policy "plans_public_read" on public.subscription_plans for select using (true);
create policy "plans_admin_write" on public.subscription_plans for all using (public.is_admin()) with check (public.is_admin());

create policy "user_subs_select_own_or_admin"
  on public.user_subscriptions for select
  using (user_id = auth.uid() or public.is_admin());

create policy "user_subs_admin_write"
  on public.user_subscriptions for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "payments_select_own_or_admin"
  on public.payment_records for select
  using (user_id = auth.uid() or public.is_admin());

-- Payment records are written only by server webhooks via service_role
create policy "payments_admin_read"
  on public.payment_records for update
  using (false)
  with check (false);

-- Advertisement Settings: public reads active flags; admin edits
create policy "ad_settings_public_read" on public.advertisement_settings for select using (true);
create policy "ad_settings_admin_write" on public.advertisement_settings for all using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- 9. Minimal Seed Data (Categories, AP Boards/Universities, Default Settings)
-- ---------------------------------------------------------------------------
insert into public.education_categories (id, title, short_label, display_order) values
  ('school', 'School (Classes 6–10 & SSC)', 'School', 1),
  ('intermediate', 'Intermediate (1st & 2nd Year)', 'Intermediate', 2),
  ('degree', 'Degree (UG)', 'Degree', 3),
  ('engineering', 'Engineering (BTech & BE)', 'Engineering', 4),
  ('diploma', 'Diploma & Polytechnic', 'Diploma', 5),
  ('postgraduate', 'Postgraduate (PG)', 'PG', 6)
on conflict (id) do nothing;

insert into public.universities_boards (slug, name, short_name, board_type) values
  ('bseap', 'BSEAP (SSC Board)', 'BSEAP', 'school_board'),
  ('bieap', 'BIEAP', 'BIEAP', 'inter_board'),
  ('jntuk', 'JNTUK', 'JNTUK', 'university'),
  ('jntua', 'JNTUA', 'JNTUA', 'university'),
  ('andhra-university', 'Andhra University', 'AU', 'university'),
  ('svu', 'SV University', 'SVU', 'university'),
  ('anu', 'Acharya Nagarjuna University', 'ANU', 'university'),
  ('sku', 'Sri Krishnadevaraya University', 'SKU', 'university'),
  ('sbtet-ap', 'SBTET AP', 'SBTET AP', 'diploma_board')
on conflict (slug) do nothing;

insert into public.advertisement_settings (id, global_ads_enabled)
values ('global', false)
on conflict (id) do nothing;

insert into public.subscription_plans (id, name, price_inr, billing_cycle, features_summary, ad_free, is_active) values
  ('free', 'Free Student Access', 0, 'free', 'Browse and preview all verified public papers.', false, true),
  ('study-plus', 'Study Plus (Planned)', 0, 'monthly', 'Future optional ad-free reading and bookmark sync.', true, false)
on conflict (id) do nothing;
