-- ============================================================================
-- JU 52nd BATCH DAY - TIME CAPSULE SAFE LOOKUP & UNLOCK RPC
-- ============================================================================

CREATE OR REPLACE FUNCTION public.lookup_time_capsule(
  p_capsule_code TEXT,
  p_email TEXT DEFAULT ''
)
RETURNS TABLE(
  capsule_code TEXT,
  name TEXT,
  dept TEXT,
  unlock_year INT,
  is_unlocked BOOLEAN,
  message TEXT
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    tc.capsule_code,
    tc.name,
    tc.dept,
    tc.unlock_year,
    (
      EXTRACT(YEAR FROM now())::INT >= COALESCE(tc.unlock_year, 2036)
      AND (
        COALESCE(trim(tc.email), '') = ''
        OR lower(trim(tc.email)) = lower(trim(COALESCE(p_email, '')))
      )
    ) AS is_unlocked,
    CASE
      WHEN EXTRACT(YEAR FROM now())::INT >= COALESCE(tc.unlock_year, 2036)
        AND (
          COALESCE(trim(tc.email), '') = ''
          OR lower(trim(tc.email)) = lower(trim(COALESCE(p_email, '')))
        )
      THEN tc.message
      ELSE NULL
    END AS message
  FROM public.time_capsules tc
  WHERE upper(trim(tc.capsule_code)) = upper(trim(p_capsule_code))
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.lookup_time_capsule(TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.lookup_time_capsule(TEXT, TEXT) TO anon, authenticated;
