-- ============================================================================
-- SECRET SANTA 2026 - ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;

-- ---- app_settings ----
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

-- ---- user_roles ----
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

-- ---- participants ----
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

-- ---- assignments ----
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
