-- ==========================================================
-- Migration: Auto Daily Blogging & Real-Time Reader Counts
-- Run this in Supabase SQL Editor
-- ==========================================================

-- 1. Add tracking & auto-blogging columns to blog_posts
ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS views INTEGER NOT NULL DEFAULT 0;
ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS source_type TEXT NOT NULL DEFAULT 'manual';
ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS topic_key TEXT;
ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS auto_publish_date DATE;

-- 2. Prevent duplicate auto-posts for the same day or same topic_key
CREATE UNIQUE INDEX IF NOT EXISTS idx_blog_posts_unique_auto_date
  ON blog_posts (auto_publish_date)
  WHERE source_type = 'auto' AND auto_publish_date IS NOT NULL AND deleted_at IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_blog_posts_unique_topic_key
  ON blog_posts (topic_key)
  WHERE topic_key IS NOT NULL AND deleted_at IS NULL;

-- 3. Atomic RPC to increment views in real time without race conditions
CREATE OR REPLACE FUNCTION increment_blog_views(post_slug TEXT)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  new_views INTEGER;
BEGIN
  UPDATE blog_posts
  SET views = COALESCE(views, 0) + 1
  WHERE slug = post_slug
    AND published = true
    AND deleted_at IS NULL
  RETURNING views INTO new_views;

  RETURN COALESCE(new_views, 0);
END;
$$;

GRANT EXECUTE ON FUNCTION increment_blog_views(TEXT) TO anon, authenticated, service_role;
