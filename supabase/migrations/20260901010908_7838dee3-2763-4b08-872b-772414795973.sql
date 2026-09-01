CREATE TABLE public.app_secrets (
  key text PRIMARY KEY,
  value text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT ALL ON public.app_secrets TO service_role;

ALTER TABLE public.app_secrets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "No client access to app secrets"
ON public.app_secrets
FOR ALL
TO authenticated
USING (false)
WITH CHECK (false);