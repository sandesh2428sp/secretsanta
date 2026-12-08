-- ============================================================================
-- SECRET SANTA 2026 - SECURE POSTGRESQL FUNCTIONS & ASSIGNMENT ENGINE
-- ============================================================================

-- Check if a user is an admin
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

-- Automatically assign default 'participant' role when an auth user is created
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

-- Safe participant name list for rendering the spinning wheel segments (authenticated only, no emails/assignments)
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

-- Atomic Secret Santa Derangement Assignment Engine (supports optional pinned pairs)
DROP FUNCTION IF EXISTS public.generate_secret_santa_assignments();
CREATE OR REPLACE FUNCTION public.generate_secret_santa_assignments(p_pinned JSONB DEFAULT '[]'::jsonb)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_settings public.app_settings%ROWTYPE;
  v_pinned JSONB := COALESCE(p_pinned, '[]'::jsonb);
  v_pinned_givers UUID[] := ARRAY[]::UUID[];
  v_pinned_receivers UUID[] := ARRAY[]::UUID[];
  v_elem JSONB;
  v_g UUID;
  v_r UUID;
  v_givers UUID[];
  v_receivers UUID[];
  v_total_participants INTEGER;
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
  -- Enforce admin check when invoked with anon or user JWT (allow service_role / SQL editor)
  IF COALESCE(auth.role(), '') IN ('anon', 'authenticated') AND NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Forbidden: Admin authorization required';
  END IF;

  IF jsonb_typeof(v_pinned) <> 'array' THEN
    RAISE EXCEPTION 'Invalid pinned pairs payload: expected a JSON array.';
  END IF;

  -- Prevent concurrent assignment generation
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

  SELECT COUNT(*)::INTEGER INTO v_total_participants FROM public.participants;
  IF v_total_participants < 2 THEN
    RAISE EXCEPTION 'At least 2 registered participants are required to generate Secret Santa assignments (currently %).', v_total_participants;
  END IF;

  -- Validate pinned pairs
  FOR v_elem IN SELECT * FROM jsonb_array_elements(v_pinned) LOOP
    v_g := (v_elem->>'giver_id')::UUID;
    v_r := (v_elem->>'receiver_id')::UUID;

    IF v_g IS NULL OR v_r IS NULL THEN
      RAISE EXCEPTION 'Each pinned pair must include giver_id and receiver_id.';
    END IF;
    IF v_g = v_r THEN
      RAISE EXCEPTION 'A participant cannot be pinned to themselves.';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM public.participants WHERE id = v_g)
       OR NOT EXISTS (SELECT 1 FROM public.participants WHERE id = v_r) THEN
      RAISE EXCEPTION 'Pinned pair references a participant that does not exist.';
    END IF;
    IF v_g = ANY(v_pinned_givers) THEN
      RAISE EXCEPTION 'Duplicate giver in pinned pairs.';
    END IF;
    IF v_r = ANY(v_pinned_receivers) THEN
      RAISE EXCEPTION 'Duplicate receiver in pinned pairs.';
    END IF;

    v_pinned_givers := array_append(v_pinned_givers, v_g);
    v_pinned_receivers := array_append(v_pinned_receivers, v_r);
  END LOOP;

  -- Collect remaining unassigned givers and receivers in randomized order
  SELECT COALESCE(array_agg(id ORDER BY gen_random_uuid()), ARRAY[]::UUID[])
  INTO v_givers
  FROM public.participants
  WHERE NOT (id = ANY(v_pinned_givers));

  SELECT COALESCE(array_agg(id ORDER BY gen_random_uuid()), ARRAY[]::UUID[])
  INTO v_receivers
  FROM public.participants
  WHERE NOT (id = ANY(v_pinned_receivers));

  v_n := COALESCE(array_length(v_givers, 1), 0);

  IF v_n = 1 AND v_givers[1] = v_receivers[1] THEN
    RAISE EXCEPTION 'Pinned pairs leave 1 unassigned participant who cannot be paired with themselves. Adjust your pinned pairs.';
  END IF;

  IF v_n > 0 THEN
    -- Rejection sampling with cryptographic Fisher-Yates shuffle
    WHILE v_attempt < v_max_attempts AND NOT v_is_derangement LOOP
      v_attempt := v_attempt + 1;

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

    -- Deterministic repair fallback if rejection sampling misses
    IF NOT v_is_derangement THEN
      FOR v_i IN 1..v_n LOOP
        IF v_givers[v_i] = v_receivers[v_i] THEN
          FOR v_j IN 1..v_n LOOP
            IF v_j <> v_i AND v_givers[v_i] <> v_receivers[v_j] AND v_givers[v_j] <> v_receivers[v_i] THEN
              v_tmp := v_receivers[v_i];
              v_receivers[v_i] := v_receivers[v_j];
              v_receivers[v_j] := v_tmp;
              EXIT;
            END IF;
          END LOOP;
        END IF;
      END LOOP;
    END IF;

    -- Verify derangement invariants before inserting
    FOR v_i IN 1..v_n LOOP
      IF v_givers[v_i] = v_receivers[v_i] THEN
        RAISE EXCEPTION 'Failed to construct a valid Secret Santa derangement.';
      END IF;
    END LOOP;
  END IF;

  -- Atomic insert of pinned + remaining assignments
  IF COALESCE(array_length(v_pinned_givers, 1), 0) > 0 THEN
    INSERT INTO public.assignments (giver_id, receiver_id, assigned_at)
    SELECT v_pinned_givers[idx], v_pinned_receivers[idx], NOW()
    FROM generate_series(1, array_length(v_pinned_givers, 1)) AS idx;
  END IF;

  IF v_n > 0 THEN
    INSERT INTO public.assignments (giver_id, receiver_id, assigned_at)
    SELECT v_givers[idx], v_receivers[idx], NOW()
    FROM generate_series(1, v_n) AS idx;
  END IF;

  UPDATE public.app_settings
  SET assignments_generated = TRUE,
      updated_at = NOW()
  WHERE id = 1;

  RETURN jsonb_build_object(
    'success', TRUE,
    'total_assigned', v_total_participants,
    'pinned_count', COALESCE(array_length(v_pinned_givers, 1), 0),
    'attempts', v_attempt
  );
END;
$$;

-- Atomic Reset Assignments Function (Admin only)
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

-- Securely fetch ONLY the authenticated user's own assignment (without marking revealed)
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

-- Securely reveal and persist reveal timestamp ONLY for the authenticated user's own assignment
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

-- Function permissions (explicitly revoke from anon because Supabase default privileges grant EXECUTE to anon)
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
