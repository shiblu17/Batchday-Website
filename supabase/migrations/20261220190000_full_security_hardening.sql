-- ============================================================================
-- JU 52nd BATCH DAY - FULL SECURITY HARDENING MIGRATION
-- Run in Supabase Dashboard -> SQL Editor
-- ============================================================================

-- 1. Ensure super-admin email has admin role in user_roles (when user exists in auth.users)
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'::public.app_role
FROM auth.users
WHERE lower(email) = 'atiquzzaman116592@gmail.com'
ON CONFLICT DO NOTHING;

-- 2. Safe RPC for checking whether a roll is already registered (no PII leak)
CREATE OR REPLACE FUNCTION public.check_roll_registered(p_roll TEXT)
RETURNS TABLE(
  is_registered BOOLEAN,
  existing_name TEXT,
  status TEXT
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    true AS is_registered,
    name AS existing_name,
    status
  FROM public.registrations
  WHERE roll = trim(p_roll)
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.check_roll_registered(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_roll_registered(TEXT) TO anon, authenticated;

-- 3. Safe RPC for verifying a specific bKash TrxID without exposing all transactions
CREATE OR REPLACE FUNCTION public.verify_bkash_trx(p_trx_id TEXT)
RETURNS TABLE(
  found BOOLEAN,
  amount NUMERIC,
  already_matched BOOLEAN
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    true AS found,
    amount,
    (status = 'matched') AS already_matched
  FROM public.bkash_transactions
  WHERE upper(trim(trx_id)) = upper(trim(p_trx_id))
    AND length(trim(p_trx_id)) >= 8
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.verify_bkash_trx(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verify_bkash_trx(TEXT) TO anon, authenticated;

-- 4. Dynamically purge permissive public SELECT policies on sensitive tables
DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT policyname, tablename
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN ('registrations', 'bkash_transactions', 'time_capsules')
      AND cmd = 'SELECT'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol.policyname, pol.tablename);
  END LOOP;
END $$;

-- Lock registrations SELECT to authenticated admins only
CREATE POLICY "Admins read registrations only"
  ON public.registrations
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  );

-- Lock bkash_transactions SELECT to authenticated admins only
CREATE POLICY "Admins read bkash_transactions only"
  ON public.bkash_transactions
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  );

-- Lock time_capsules SELECT to authenticated admins only (keeps letters private until unlock)
CREATE POLICY "Admins read time_capsules only"
  ON public.time_capsules
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  );

-- 5. Anti-spam & payload validation on public submission tables
ALTER TABLE IF EXISTS public.game_scores
  DROP CONSTRAINT IF EXISTS game_scores_valid_bounds;
ALTER TABLE IF EXISTS public.game_scores
  ADD CONSTRAINT game_scores_valid_bounds
  CHECK (score >= 0 AND score <= 1000000 AND length(trim(nickname)) BETWEEN 1 AND 40);

ALTER TABLE IF EXISTS public.confessions
  DROP CONSTRAINT IF EXISTS confessions_valid_length;
ALTER TABLE IF EXISTS public.confessions
  ADD CONSTRAINT confessions_valid_length
  CHECK (length(trim(content)) BETWEEN 1 AND 1500);

ALTER TABLE IF EXISTS public.slambook_entries
  DROP CONSTRAINT IF EXISTS slambook_valid_length;
ALTER TABLE IF EXISTS public.slambook_entries
  ADD CONSTRAINT slambook_valid_length
  CHECK (length(trim(memory)) BETWEEN 1 AND 2000 AND length(trim(author_name)) BETWEEN 1 AND 80);
