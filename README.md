# 🎅 SECRET SANTA 2026

A full-stack, production-ready **Secret Santa Web Application** built with **Next.js (App Router, JavaScript)**, **Tailwind CSS**, **Supabase (PostgreSQL + Auth + Row Level Security)**, **Framer Motion**, and **Lucide React**.

---

## ✨ Features

- **Festive Christmas UI**: Dark Pine, Christmas Red, Snow White, and Gold theme with animated snowfall, custom SVG tree & gift illustrations, Christmas 2026 countdown, and responsive glassmorphism.
- **Participant Registration & Profiles**: Validated registration with duplicate email prevention, instant login, registration progress bar, and wishlist editing before registration closes.
- **Personalized Dashboard**: Live registration status, wishlist management, assignment readiness, and quick link to the spinning wheel.
- **Interactive Spinning Wheel (`/find-santa`)**: Smooth SVG wheel with marquee bulbs, spring-animated pointer, realistic deceleration physics, Web Audio tick & chime sound effects (mutable), confetti burst, and backend-persisted assignment reveal.
- **Atomic PostgreSQL Assignment Engine**: Cryptographic Fisher-Yates derangement inside a locked PostgreSQL transaction (`pg_advisory_xact_lock`) ensuring zero self-assignments, zero duplicate givers/receivers, and full rollback safety.
- **Role-Protected Admin Console (`/admin`)**: Enforced server-side RBAC + PostgreSQL RLS to search/delete participants, close/reopen registrations, generate/reset assignments (with strong confirmation), view live reveal stats, and export CSV.

---

## 🗄️ Step 1: Supabase Database Setup

1. Create a new project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in your Supabase Dashboard.
3. Copy the entire contents of [`supabase/setup.sql`](./supabase/setup.sql) and click **Run**.
   *(Alternatively, run `supabase/schema.sql`, `supabase/functions.sql`, and `supabase/policies.sql` in that order.)*
4. Go to **Project Settings → API** and copy:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` *(server-only!)*

---

## ⚙️ Step 2: Local Environment Setup

1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. Fill in your Supabase credentials in `.env.local`:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```
3. Install dependencies and start the development server:
   ```bash
   npm install
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000).

---

## 👑 Step 3: Creating Your First Admin User

1. Register your organizer account normally through `/register`.
2. In **Supabase Dashboard → SQL Editor**, run:
   ```sql
   INSERT INTO public.user_roles (user_id, role)
   SELECT id, 'admin'
   FROM auth.users
   WHERE email = 'your-admin-email@example.com'
   ON CONFLICT (user_id) DO UPDATE SET role = 'admin';
   ```
3. Refresh `/dashboard` or visit `/admin` — you now have full organizer access!

---

## 🧪 Running Tests & Production Build

```bash
# Run derangement, validation, and security utility tests
npm run test:derangement

# Run ESLint check
npm run lint

# Verify production build
npm run build
```

---

## 🚀 Step 4: Deploying to Vercel

1. Push this repository to GitHub / GitLab / Bitbucket.
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository.
3. Add these **Environment Variables** in Vercel Project Settings:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_SITE_URL` → set to your production URL (e.g. `https://secret-santa-2026.vercel.app`)
4. Deploy!
5. In **Supabase Dashboard → Authentication → URL Configuration**:
   - Set **Site URL** to your Vercel production URL (e.g. `https://secret-santa-2026.vercel.app`)
   - Add Redirect URLs:
     - `https://secret-santa-2026.vercel.app/**`
     - `http://localhost:3000/**`

---

## 🔐 Security Highlights

- `SUPABASE_SERVICE_ROLE_KEY` is strictly isolated to server-side `lib/supabase/admin.js` and never exposed to client code.
- Row Level Security (RLS) prevents any participant from querying `assignments` rows where `giver_id <> auth.uid()`.
- Assignment generation runs inside PostgreSQL with `pg_advisory_xact_lock`, `CHECK (giver_id <> receiver_id)`, and `UNIQUE` constraints on both `giver_id` and `receiver_id`.
- Admin routes verify JWT identity (`supabase.auth.getUser()`) and `user_roles.role === 'admin'` on every request.
