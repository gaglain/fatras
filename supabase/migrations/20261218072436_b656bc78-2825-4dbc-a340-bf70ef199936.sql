CREATE TABLE public.spam_rejections (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL,
  reasons text[] NOT NULL DEFAULT '{}',
  sender_name text,
  sender_email text,
  content text NOT NULL DEFAULT '',
  form_id uuid
);
GRANT SELECT, DELETE ON public.spam_rejections TO authenticated;
GRANT ALL ON public.spam_rejections TO service_role;
ALTER TABLE public.spam_rejections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Management reads spam journal" ON public.spam_rejections FOR SELECT TO authenticated
  USING (public.has_any_role(auth.uid(), ARRAY['super_admin','admin','manager']::public.app_role[]));
CREATE POLICY "Management deletes spam journal" ON public.spam_rejections FOR DELETE TO authenticated
  USING (public.has_any_role(auth.uid(), ARRAY['super_admin','admin','manager']::public.app_role[]));
CREATE INDEX spam_rejections_created_at_idx ON public.spam_rejections (created_at DESC);