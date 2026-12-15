-- Ejecuta este SQL una sola vez en el SQL Editor de tu proyecto Supabase
-- para que la plataforma comparta todo el estado en tiempo real entre todos los navegadores y despliegues en Vercel.

CREATE TABLE IF NOT EXISTS public.app_live_state (
  id text PRIMARY KEY,
  state jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.app_live_state ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "deinsa_live_state_select" ON public.app_live_state;
CREATE POLICY "deinsa_live_state_select"
  ON public.app_live_state
  FOR SELECT
  TO anon, authenticated, service_role
  USING (true);

DROP POLICY IF EXISTS "deinsa_live_state_insert" ON public.app_live_state;
CREATE POLICY "deinsa_live_state_insert"
  ON public.app_live_state
  FOR INSERT
  TO anon, authenticated, service_role
  WITH CHECK (true);

DROP POLICY IF EXISTS "deinsa_live_state_update" ON public.app_live_state;
CREATE POLICY "deinsa_live_state_update"
  ON public.app_live_state
  FOR UPDATE
  TO anon, authenticated, service_role
  USING (true)
  WITH CHECK (true);
