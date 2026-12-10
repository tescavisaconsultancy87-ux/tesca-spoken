-- ============================================================================
-- TESCA Spoken English (tesca.co) — Personal LinkedIn OAuth & Auto-Publish
-- ============================================================================
-- Creates:
--   1. public.linkedin_connections   (stores encrypted OAuth tokens & profile)
--   2. public.blog_social_shares     (tracks per-blog LinkedIn shares + dedupe)
--
-- HOW TO RUN: Supabase Dashboard -> SQL Editor -> Paste & Run.
-- Idempotent: safe to re-run anytime.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.linkedin_connections (
  id TEXT PRIMARY KEY DEFAULT 'primary',
  member_urn TEXT,
  member_id TEXT,
  member_name TEXT,
  member_picture TEXT,
  encrypted_access_token TEXT,
  encrypted_refresh_token TEXT,
  scopes TEXT,
  expires_at TIMESTAMPTZ,
  refresh_expires_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'disconnected'
    CHECK (status IN ('connected', 'reauth_required', 'disconnected')),
  last_error TEXT,
  last_published_at TIMESTAMPTZ,
  connected_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.blog_social_shares (
  id BIGSERIAL PRIMARY KEY,
  blog_id UUID NOT NULL REFERENCES public.blog_posts(id) ON DELETE CASCADE,
  platform TEXT NOT NULL DEFAULT 'linkedin',
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'published', 'failed', 'reauth_required')),
  external_post_id TEXT,
  post_url TEXT,
  published_at TIMESTAMPTZ,
  error_message TEXT,
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  CONSTRAINT uq_blog_social_shares_blog_platform UNIQUE (blog_id, platform)
);

CREATE INDEX IF NOT EXISTS idx_blog_social_shares_status
  ON public.blog_social_shares (platform, status, updated_at DESC);

ALTER TABLE public.linkedin_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_social_shares ENABLE ROW LEVEL SECURITY;

-- Restrict direct anon/client reads: only service_role (server & cron) or admins may access
DROP POLICY IF EXISTS "Allow admins full access on linkedin_connections" ON public.linkedin_connections;
CREATE POLICY "Allow admins full access on linkedin_connections"
ON public.linkedin_connections
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
  )
);

DROP POLICY IF EXISTS "Allow service role full access on linkedin_connections" ON public.linkedin_connections;
CREATE POLICY "Allow service role full access on linkedin_connections"
ON public.linkedin_connections
FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "Allow admins full access on blog_social_shares" ON public.blog_social_shares;
CREATE POLICY "Allow admins full access on blog_social_shares"
ON public.blog_social_shares
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
  )
);

DROP POLICY IF EXISTS "Allow service role full access on blog_social_shares" ON public.blog_social_shares;
CREATE POLICY "Allow service role full access on blog_social_shares"
ON public.blog_social_shares
FOR ALL
TO service_role
USING (true)
WITH CHECK (true);
