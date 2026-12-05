-- ============================================================================
-- SECRET SANTA 2026 - DATABASE SCHEMA
-- ============================================================================
-- Run this first (or run supabase/setup.sql which combines schema, functions,
-- and policies in the exact dependency order).

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. App Settings (Singleton configuration row with id = 1)
CREATE TABLE IF NOT EXISTS public.app_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  registration_open BOOLEAN NOT NULL DEFAULT TRUE,
  assignments_generated BOOLEAN NOT NULL DEFAULT FALSE,
  event_name TEXT NOT NULL DEFAULT 'SECRET SANTA 2026',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.app_settings (id, registration_open, assignments_generated, event_name)
VALUES (1, TRUE, FALSE, 'SECRET SANTA 2026')
ON CONFLICT (id) DO NOTHING;

-- 2. User Roles (Role-Based Access Control)
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'participant' CHECK (role IN ('admin', 'participant')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles (user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_role ON public.user_roles (role);

-- 3. Participants
CREATE TABLE IF NOT EXISTS public.participants (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 2 AND char_length(name) <= 100),
  email TEXT NOT NULL UNIQUE CHECK (char_length(trim(email)) >= 5 AND char_length(email) <= 255),
  wishlist TEXT NOT NULL DEFAULT '' CHECK (char_length(wishlist) <= 2000),
  gift_preferences TEXT NOT NULL DEFAULT '' CHECK (char_length(gift_preferences) <= 1000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_participants_email_lower ON public.participants (lower(email));
CREATE INDEX IF NOT EXISTS idx_participants_created_at ON public.participants (created_at);

-- 4. Secret Santa Assignments
CREATE TABLE IF NOT EXISTS public.assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  giver_id UUID NOT NULL UNIQUE REFERENCES public.participants(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL UNIQUE REFERENCES public.participants(id) ON DELETE CASCADE,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revealed_at TIMESTAMPTZ NULL,
  CONSTRAINT assignments_no_self_match CHECK (giver_id <> receiver_id)
);

CREATE INDEX IF NOT EXISTS idx_assignments_giver_id ON public.assignments (giver_id);
CREATE INDEX IF NOT EXISTS idx_assignments_receiver_id ON public.assignments (receiver_id);
CREATE INDEX IF NOT EXISTS idx_assignments_revealed_at ON public.assignments (revealed_at);

-- Updated_at trigger helper
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_participants_updated_at ON public.participants;
CREATE TRIGGER trg_participants_updated_at
  BEFORE UPDATE ON public.participants
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_app_settings_updated_at ON public.app_settings;
CREATE TRIGGER trg_app_settings_updated_at
  BEFORE UPDATE ON public.app_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
