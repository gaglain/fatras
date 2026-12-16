CREATE OR REPLACE FUNCTION public.get_form_shared_answers(p_form_id uuid)
RETURNS TABLE(submitted_at timestamptz, respondent text, answers jsonb)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH f AS (
    SELECT fields FROM public.forms WHERE id = p_form_id AND jsonb_typeof(fields) = 'array'
  ),
  shared AS (
    SELECT e->>'id' AS fid
    FROM f, jsonb_array_elements(f.fields) e
    WHERE e->>'type' IN ('date_poll', 'media_review')
      AND COALESCE(e->>'showOthers', 'true') <> 'false'
  ),
  texts AS (
    SELECT e->>'id' AS fid, COALESCE(e->>'label', '') AS label, ord
    FROM f, jsonb_array_elements(f.fields) WITH ORDINALITY t(e, ord)
    WHERE e->>'type' = 'text'
  ),
  namef AS (
    SELECT fid, ord FROM texts WHERE label ~* '(nom|name)'
    UNION ALL
    SELECT fid, ord FROM (SELECT fid, ord FROM texts ORDER BY ord LIMIT 1) first_text
    WHERE NOT EXISTS (SELECT 1 FROM texts WHERE label ~* '(nom|name)')
  )
  SELECT
    s.created_at,
    NULLIF(left(trim((SELECT string_agg(s.data->>n.fid, ' ' ORDER BY n.ord) FROM namef n)), 120), ''),
    COALESCE((SELECT jsonb_object_agg(sh.fid, s.data->sh.fid) FROM shared sh WHERE s.data ? sh.fid), '{}'::jsonb)
  FROM public.form_submissions s
  WHERE s.form_id = p_form_id
    AND EXISTS (SELECT 1 FROM shared)
  ORDER BY s.created_at
  LIMIT 500
$$;

REVOKE ALL ON FUNCTION public.get_form_shared_answers(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_form_shared_answers(uuid) TO anon, authenticated, service_role;