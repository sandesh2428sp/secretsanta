-- ============================================================================
-- SECRET SANTA 2026 - COMPLETE SUPABASE SQL SETUP
-- ============================================================================
-- Paste and execute this entire file inside Supabase Dashboard -> SQL Editor.
-- It sets up tables, constraints, indexes, triggers, RLS policies, and the
-- atomic PostgreSQL Secret Santa derangement engine.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. TABLES
-- ----------------------------------------------------------------------------

-- Singleton application settings (id = 1)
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

-- Role-based access control
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'participant' CHECK (role IN ('admin', 'participant')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles (user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_role ON public.user_roles (role);

-- Registered participants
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

-- Secret Santa assignments (strict uniqueness + no self-assignment)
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

-- ----------------------------------------------------------------------------
-- 2. HELPER FUNCTIONS & TRIGGERS
-- ----------------------------------------------------------------------------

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

-- Admin role check helper
CREATE OR REPLACE FUNCTION public.is_admin(uid UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = uid
      AND role = 'admin'
  );
$$;

-- Prevent participants from mutating immutable identity fields (id/email) on update
CREATE OR REPLACE FUNCTION public.protect_participant_identity()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin(auth.uid()) THEN
    IF NEW.id <> OLD.id OR lower(NEW.email) <> lower(OLD.email) THEN
      RAISE EXCEPTION 'Email and user ID cannot be changed after registration.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_participant_identity ON public.participants;
CREATE TRIGGER trg_protect_participant_identity
  BEFORE UPDATE ON public.participants
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_participant_identity();

-- Automatically assign default 'participant' role on auth user creation
CREATE OR REPLACE FUNCTION public.handle_new_auth_user_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'participant')
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_on_auth_user_created_role ON auth.users;
CREATE TRIGGER trg_on_auth_user_created_role
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_auth_user_role();

-- ----------------------------------------------------------------------------
-- 3. SECURE APPLICATION & ASSIGNMENT ENGINE FUNCTIONS
-- ----------------------------------------------------------------------------

-- Public aggregate event stats (zero PII exposed)
CREATE OR REPLACE FUNCTION public.get_public_event_stats()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_settings public.app_settings%ROWTYPE;
  v_participant_count INTEGER;
  v_assignments_count INTEGER;
  v_revealed_count INTEGER;
BEGIN
  SELECT * INTO v_settings FROM public.app_settings WHERE id = 1;
  SELECT COUNT(*)::INTEGER INTO v_participant_count FROM public.participants;
  SELECT COUNT(*)::INTEGER INTO v_assignments_count FROM public.assignments;
  SELECT COUNT(*)::INTEGER INTO v_revealed_count FROM public.assignments WHERE revealed_at IS NOT NULL;

  RETURN jsonb_build_object(
    'event_name', COALESCE(v_settings.event_name, 'SECRET SANTA 2026'),
    'registration_open', COALESCE(v_settings.registration_open, TRUE),
    'assignments_generated', COALESCE(v_settings.assignments_generated, FALSE),
    'participant_count', COALESCE(v_participant_count, 0),
    'assignments_count', COALESCE(v_assignments_count, 0),
    'revealed_count', COALESCE(v_revealed_count, 0)
  );
END;
$$;

-- Safe participant name list for rendering spinning wheel segments (authenticated users only)
CREATE OR REPLACE FUNCTION public.get_wheel_participants()
RETURNS TABLE (id UUID, name TEXT)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  RETURN QUERY
  SELECT p.id, p.name
  FROM public.participants p
  ORDER BY p.name ASC, p.created_at ASC;
END;
$$;

-- Atomic Secret Santa Derangement Assignment Engine
CREATE OR REPLACE FUNCTION public.generate_secret_santa_assignments()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_settings public.app_settings%ROWTYPE;
  v_givers UUID[];
  v_receivers UUID[];
  v_n INTEGER;
  v_i INTEGER;
  v_j INTEGER;
  v_tmp UUID;
  v_attempt INTEGER := 0;
  v_max_attempts INTEGER := 250;
  v_is_derangement BOOLEAN := FALSE;
  v_bytes BYTEA;
  v_rand_int BIGINT;
BEGIN
  IF COALESCE(auth.role(), '') IN ('anon', 'authenticated') AND NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Forbidden: Admin authorization required';
  END IF;

  -- Prevent concurrent assignment generation across requests
  PERFORM pg_advisory_xact_lock(20261225);

  SELECT * INTO v_settings FROM public.app_settings WHERE id = 1 FOR UPDATE;

  IF NOT FOUND THEN
    INSERT INTO public.app_settings (id, registration_open, assignments_generated, event_name)
    VALUES (1, FALSE, FALSE, 'SECRET SANTA 2026')
    RETURNING * INTO v_settings;
  END IF;

  IF v_settings.registration_open THEN
    RAISE EXCEPTION 'Registration must be closed before generating Secret Santa assignments.';
  END IF;

  IF v_settings.assignments_generated OR EXISTS (SELECT 1 FROM public.assignments) THEN
    RAISE EXCEPTION 'Assignments have already been generated. Reset existing assignments before regenerating.';
  END IF;

  SELECT array_agg(id ORDER BY gen_random_uuid())
  INTO v_givers
  FROM public.participants;

  v_n := COALESCE(array_length(v_givers, 1), 0);

  IF v_n < 2 THEN
    RAISE EXCEPTION 'At least 2 registered participants are required to generate Secret Santa assignments (currently %).', v_n;
  END IF;

  -- Cryptographic Fisher-Yates derangement
  WHILE v_attempt < v_max_attempts AND NOT v_is_derangement LOOP
    v_attempt := v_attempt + 1;
    v_receivers := v_givers;

    FOR v_i IN REVERSE v_n..2 LOOP
      v_bytes := gen_random_bytes(4);
      v_rand_int := (
        (get_byte(v_bytes, 0)::BIGINT << 24) |
        (get_byte(v_bytes, 1)::BIGINT << 16) |
        (get_byte(v_bytes, 2)::BIGINT << 8)  |
        get_byte(v_bytes, 3)::BIGINT
      );
      v_j := (v_rand_int % v_i) + 1;
      v_tmp := v_receivers[v_i];
      v_receivers[v_i] := v_receivers[v_j];
      v_receivers[v_j] := v_tmp;
    END LOOP;

    v_is_derangement := TRUE;
    FOR v_i IN 1..v_n LOOP
      IF v_givers[v_i] = v_receivers[v_i] THEN
        v_is_derangement := FALSE;
        EXIT;
      END IF;
    END LOOP;
  END LOOP;

  -- Guaranteed cyclic fallback on cryptographic shuffle if rejection sampling misses
  IF NOT v_is_derangement THEN
    v_receivers := v_givers;
    FOR v_i IN 1..v_n LOOP
      IF v_i < v_n THEN
        v_receivers[v_i] := v_givers[v_i + 1];
      ELSE
        v_receivers[v_i] := v_givers[1];
      END IF;
    END LOOP;
  END IF;

  FOR v_i IN 1..v_n LOOP
    IF v_givers[v_i] = v_receivers[v_i] THEN
      RAISE EXCEPTION 'Failed to construct a valid Secret Santa derangement.';
    END IF;
  END LOOP;

  INSERT INTO public.assignments (giver_id, receiver_id, assigned_at)
  SELECT v_givers[idx], v_receivers[idx], NOW()
  FROM generate_series(1, v_n) AS idx;

  UPDATE public.app_settings
  SET assignments_generated = TRUE,
      updated_at = NOW()
  WHERE id = 1;

  RETURN jsonb_build_object(
    'success', TRUE,
    'total_assigned', v_n,
    'attempts', v_attempt
  );
END;
$$;

-- Atomic reset assignments (Admin only)
CREATE OR REPLACE FUNCTION public.reset_secret_santa_assignments()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_deleted INTEGER;
BEGIN
  IF COALESCE(auth.role(), '') IN ('anon', 'authenticated') AND NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Forbidden: Admin authorization required';
  END IF;

  PERFORM pg_advisory_xact_lock(20261225);

  DELETE FROM public.assignments WHERE id IS NOT NULL;
  GET DIAGNOSTICS v_deleted = ROW_COUNT;

  UPDATE public.app_settings
  SET assignments_generated = FALSE,
      updated_at = NOW()
  WHERE id = 1;

  RETURN jsonb_build_object(
    'success', TRUE,
    'deleted_count', v_deleted
  );
END;
$$;

-- Fetch authenticated user's own assignment
CREATE OR REPLACE FUNCTION public.get_my_assignment()
RETURNS TABLE (
  assignment_id UUID,
  receiver_id UUID,
  receiver_name TEXT,
  receiver_wishlist TEXT,
  receiver_gift_preferences TEXT,
  assigned_at TIMESTAMPTZ,
  revealed_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  RETURN QUERY
  SELECT
    a.id AS assignment_id,
    r.id AS receiver_id,
    r.name AS receiver_name,
    r.wishlist AS receiver_wishlist,
    r.gift_preferences AS receiver_gift_preferences,
    a.assigned_at,
    a.revealed_at
  FROM public.assignments a
  INNER JOIN public.participants r ON r.id = a.receiver_id
  WHERE a.giver_id = auth.uid()
  LIMIT 1;
END;
$$;

-- Reveal and persist reveal timestamp for authenticated user's own assignment
CREATE OR REPLACE FUNCTION public.reveal_my_assignment()
RETURNS TABLE (
  assignment_id UUID,
  receiver_id UUID,
  receiver_name TEXT,
  receiver_wishlist TEXT,
  receiver_gift_preferences TEXT,
  assigned_at TIMESTAMPTZ,
  revealed_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  UPDATE public.assignments AS a
  SET revealed_at = COALESCE(a.revealed_at, NOW())
  WHERE a.giver_id = auth.uid();

  RETURN QUERY
  SELECT
    a.id AS assignment_id,
    r.id AS receiver_id,
    r.name AS receiver_name,
    r.wishlist AS receiver_wishlist,
    r.gift_preferences AS receiver_gift_preferences,
    a.assigned_at,
    a.revealed_at
  FROM public.assignments a
  INNER JOIN public.participants r ON r.id = a.receiver_id
  WHERE a.giver_id = auth.uid()
  LIMIT 1;
END;
$$;

-- ----------------------------------------------------------------------------
-- 4. ROW LEVEL SECURITY POLICIES
-- ----------------------------------------------------------------------------

ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read app_settings" ON public.app_settings;
CREATE POLICY "Public can read app_settings"
  ON public.app_settings
  FOR SELECT
  TO anon, authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "Admins can modify app_settings" ON public.app_settings;
CREATE POLICY "Admins can modify app_settings"
  ON public.app_settings
  FOR ALL
  TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Users can read own role or admins read all" ON public.user_roles;
CREATE POLICY "Users can read own role or admins read all"
  ON public.user_roles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Only admins can insert user_roles" ON public.user_roles;
CREATE POLICY "Only admins can insert user_roles"
  ON public.user_roles
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Only admins can update user_roles" ON public.user_roles;
CREATE POLICY "Only admins can update user_roles"
  ON public.user_roles
  FOR UPDATE
  TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Only admins can delete user_roles" ON public.user_roles;
CREATE POLICY "Only admins can delete user_roles"
  ON public.user_roles
  FOR DELETE
  TO authenticated
  USING (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Participants can read own profile or admins read all" ON public.participants;
CREATE POLICY "Participants can read own profile or admins read all"
  ON public.participants
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Users can insert own participant record while registration open" ON public.participants;
CREATE POLICY "Users can insert own participant record while registration open"
  ON public.participants
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = id
    AND EXISTS (
      SELECT 1 FROM public.app_settings
      WHERE id = 1 AND registration_open = TRUE AND assignments_generated = FALSE
    )
  );

DROP POLICY IF EXISTS "Participants can update own profile while registration open or admins" ON public.participants;
CREATE POLICY "Participants can update own profile while registration open or admins"
  ON public.participants
  FOR UPDATE
  TO authenticated
  USING (
    public.is_admin(auth.uid())
    OR (
      auth.uid() = id
      AND EXISTS (
        SELECT 1 FROM public.app_settings
        WHERE id = 1 AND registration_open = TRUE AND assignments_generated = FALSE
      )
    )
  )
  WITH CHECK (
    public.is_admin(auth.uid())
    OR (
      auth.uid() = id
      AND EXISTS (
        SELECT 1 FROM public.app_settings
        WHERE id = 1 AND registration_open = TRUE AND assignments_generated = FALSE
      )
    )
  );

DROP POLICY IF EXISTS "Only admins can delete participants" ON public.participants;
CREATE POLICY "Only admins can delete participants"
  ON public.participants
  FOR DELETE
  TO authenticated
  USING (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Participants can view only their own giver assignment or admins all" ON public.assignments;
CREATE POLICY "Participants can view only their own giver assignment or admins all"
  ON public.assignments
  FOR SELECT
  TO authenticated
  USING (auth.uid() = giver_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "No direct client inserts on assignments" ON public.assignments;
CREATE POLICY "No direct client inserts on assignments"
  ON public.assignments
  FOR INSERT
  TO authenticated
  WITH CHECK (FALSE);

DROP POLICY IF EXISTS "No direct client updates on assignments" ON public.assignments;
CREATE POLICY "No direct client updates on assignments"
  ON public.assignments
  FOR UPDATE
  TO authenticated
  USING (FALSE)
  WITH CHECK (FALSE);

DROP POLICY IF EXISTS "No direct client deletes on assignments" ON public.assignments;
CREATE POLICY "No direct client deletes on assignments"
  ON public.assignments
  FOR DELETE
  TO authenticated
  USING (FALSE);

-- ----------------------------------------------------------------------------
-- 5. FUNCTION PERMISSIONS
-- ----------------------------------------------------------------------------

REVOKE ALL ON FUNCTION public.is_admin(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin(UUID) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.get_public_event_stats() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_event_stats() TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.get_wheel_participants() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_wheel_participants() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.generate_secret_santa_assignments(JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.generate_secret_santa_assignments(JSONB) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.reset_secret_santa_assignments() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reset_secret_santa_assignments() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.get_my_assignment() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_assignment() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.reveal_my_assignment() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reveal_my_assignment() TO authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 6. PROMOTE FIRST ADMIN (Replace email below after registering!)
-- ----------------------------------------------------------------------------
-- INSERT INTO public.user_roles (user_id, role)
-- SELECT id, 'admin' FROM auth.users WHERE email = 'admin@example.com'
-- ON CONFLICT (user_id) DO UPDATE SET role = 'admin';
