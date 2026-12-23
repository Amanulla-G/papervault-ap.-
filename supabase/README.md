# PAPERVAULT — Supabase Backend & Storage Setup Guide

> **Status:** SQL migrations, Express API proxy, SHA-256 duplicate detection, and signed URL routes are prepared in this repo, but **not yet connected** to a live Supabase project until you configure the project and environment variables below.

## 1. Create a Free Supabase Project
1. Go to [supabase.com](https://supabase.com), create a free account and a new project (pick **Mumbai / ap-south-1** for lowest latency to Andhra Pradesh).
2. Copy your **Project URL**, **anon public key**, and **service_role secret key** from **Project Settings -> API**.
   - **NEVER** put `SUPABASE_SERVICE_ROLE_KEY` in frontend code, `VITE_*` variables, or Git.

## 2. Run Database & Storage Migrations
In **Supabase Dashboard -> SQL Editor**, execute these files in exact order:
1. `supabase/migrations/0001_initial_schema.sql`
   - Creates all 15 entities (`auth.users` link, `profiles`, `education_categories`, `universities_boards`, `courses`, `branches`, `subjects`, `question_papers`, `paper_submissions`, `verification_records`, `reports`, `subscription_plans`, `user_subscriptions`, `payment_records`, `advertisement_settings`).
   - Enables Row Level Security (RLS) on every table.
   - Blocks non-service-role users from changing their `role` to `'admin'`.
   - Enforces SHA-256 uniqueness on `question_papers` and active `paper_submissions`.
2. `supabase/migrations/0002_storage_buckets_and_policies.sql`
   - Creates two separate buckets:
     - **`papervault-pending`** (private, 15 MB max, `application/pdf` only) — holds unverified student uploads.
     - **`papervault-approved`** (separate storage, non-public by default, 15 MB max, `application/pdf` only) — holds verified, permitted papers only.
   - Applies strict `storage.objects` RLS policies tied to `public.is_admin()` and `question_papers.publishing_permission = true`.

## 3. Enable Email Authentication
1. Go to **Authentication -> Providers -> Email**.
2. Enable Email sign-in and keep **Confirm email** turned on for production.
3. Add your Development and Shared App URLs under **Authentication -> URL Configuration -> Redirect URLs**.

## 4. Promote Your First Administrator (SQL Only)
Every new signup automatically receives the `student` role via `handle_new_user()`. After signing up with your admin email, run this in **SQL Editor**:

```sql
update public.profiles
set role = 'admin'
where email = 'your-admin-email@example.com';
```

## 5. Configure Environment Variables (AI Studio Settings -> Secrets)
Add these server-side environment variables (see `.env.example`):

| Variable | Where | Purpose |
| --- | --- | --- |
| `SUPABASE_URL` | Server only | Your Supabase project URL |
| `SUPABASE_ANON_KEY` | Server only | Used to verify incoming user JWTs |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server only (secret)** | Used only by Express API for validated uploads, SHA-256 checks, signed URLs, and admin promotions |
| `SUPABASE_PENDING_BUCKET` | Server only | `papervault-pending` |
| `SUPABASE_APPROVED_BUCKET` | Server only | `papervault-approved` |
| `PDF_MAX_BYTES` | Server only | `15728640` (15 MB) |
| `SIGNED_URL_TTL_SECONDS` | Server only | `300` (5 min for private admin review) |
| `APPROVED_URL_TTL_SECONDS` | Server only | `900` (15 min for verified public PDF preview/download) |
| `VITE_SUPABASE_URL` | Browser (optional) | Needed only to enable live Supabase email login in the UI |
| `VITE_SUPABASE_ANON_KEY` | Browser (optional) | Safe with RLS enabled |

## 6. How Secure PDF Flow Works
1. **Student Upload (`POST /api/submissions/upload`)**
   - Requires verified Supabase Bearer token (`student` or `admin`).
   - Validates MIME type, `.pdf` extension, non-empty size (`<= 15 MB`), and real **`%PDF-` magic bytes** on the server.
   - Computes **SHA-256** on the uploaded bytes and rejects duplicates (`409 Conflict`) matching an approved paper or pending submission.
   - Discards the original filename and generates a safe unique path: `<user_id>/<year>/<sha256_prefix12>-<uuid>.pdf`.
   - Uploads strictly to private **`papervault-pending`** with `status = 'PENDING'`. Rolls back the file if the database insert fails.
2. **Student Access (`GET /api/submissions/mine`)**
   - Returns only the signed-in student's own permitted fields (`referenceId`, `status`, `subject`, `reviewNote`, `sha256` prefix) — never private storage paths or signed URLs for unverified uploads.
3. **Admin Review (`GET /api/admin/submissions/:id/review-url`)**
   - Requires DB-verified `profiles.role = 'admin'`.
   - Returns a short-lived signed URL (5 min, `Cache-Control: no-store`) to inspect the private PDF in `papervault-pending`.
4. **Admin Approve / Reject (`POST /api/admin/submissions/:id/decision`)**
   - Requires DB-verified `profiles.role = 'admin'`.
   - Approving requires all 8 checklist confirmations + `publishingPermission: true` + `permission_confirmed = true` on the submission.
   - Copies the PDF into **`papervault-approved`** under a new safe path, creates the `question_papers` record, logs the 8-point audit row in `verification_records`, marks the submission `APPROVED`, and deletes the pending copy.
   - Rejecting requires a review note (>= 5 chars) and keeps the file strictly private (never published).
5. **Public PDF Access (`GET /api/papers/:id/pdf-url`)**
   - Checks `verification_status = 'approved'`, `publishing_permission = true`, and `storage_bucket = 'papervault-approved'`.
   - Enforces `is_download_authorized = true` for `?mode=download`.
   - Returns a short-lived signed URL (15 min) with `Cache-Control: no-store`.

## 7. Supabase Free-Tier Limits (Plan Ahead)
- **Database size:** 500 MB (plenty for metadata; PDFs must stay in Storage, never in Postgres).
- **File storage:** 1 GB total across both buckets (~66–250 scanned PDFs depending on compression). Encourage compressed 1–4 MB PDFs.
- **Cached / uncached egress:** 5 GB / month free (repeated large PDF downloads count against egress; consider Cloudflare R2 later if traffic grows).
- **Max single upload:** 50 MB on Free plan (PAPERVAULT intentionally caps uploads at **15 MB**).
- **Monthly Active Users (MAU):** 50,000 free for Supabase Auth.
- **Project pausing:** Free projects pause automatically after **7 days of inactivity** (can be manually restored in the dashboard).
- **Backups:** Daily automatic backups are not included on the Free tier—export metadata periodically.
- **No paid upgrade required** to build and test PAPERVAULT on the Free tier.
