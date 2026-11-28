import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { checkRateLimit, formatFriendlyError, getClientIp } from '@/lib/security';

const SLUG_REGEX = /^[a-z0-9-]{1,150}$/i;

function getAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!supabaseUrl || !serviceRoleKey) return null;
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const ip = getClientIp(request);
    if (!checkRateLimit(ip, 120, 60000).success) {
      return NextResponse.json({ error: 'Too many requests.' }, { status: 429 });
    }

    const { slug } = await params;
    if (!slug || !SLUG_REGEX.test(slug)) {
      return NextResponse.json({ error: 'Invalid slug.' }, { status: 400 });
    }

    const adminClient = getAdminClient();
    if (!adminClient) {
      return NextResponse.json({ views: 0 }, { headers: { 'Cache-Control': 'no-store' } });
    }

    const { data, error } = await adminClient
      .from('blog_posts')
      .select('views')
      .eq('slug', slug)
      .eq('published', true)
      .is('deleted_at', null)
      .maybeSingle();

    if (error) {
      // Column may not exist yet before SQL migration
      return NextResponse.json({ views: 0, pendingMigration: true }, { headers: { 'Cache-Control': 'no-store' } });
    }

    return NextResponse.json(
      { slug, views: typeof data?.views === 'number' ? data.views : 0 },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error: unknown) {
    console.error('[Blog Views GET] Error:', error);
    return NextResponse.json({ error: formatFriendlyError(error) }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const ip = getClientIp(request);
    if (!checkRateLimit(ip, 60, 60000).success) {
      return NextResponse.json({ error: 'Too many requests.' }, { status: 429 });
    }

    const { slug } = await params;
    if (!slug || !SLUG_REGEX.test(slug)) {
      return NextResponse.json({ error: 'Invalid slug.' }, { status: 400 });
    }

    const adminClient = getAdminClient();
    if (!adminClient) {
      return NextResponse.json({ slug, views: 1 }, { headers: { 'Cache-Control': 'no-store' } });
    }

    // 1. Prefer atomic RPC increment_blog_views
    const rpcRes = await adminClient.rpc('increment_blog_views', { post_slug: slug });
    if (!rpcRes.error && typeof rpcRes.data === 'number') {
      return NextResponse.json(
        { slug, views: rpcRes.data },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    // 2. Fallback: read-and-increment if views column exists without RPC
    const { data: post, error: fetchErr } = await adminClient
      .from('blog_posts')
      .select('id, views')
      .eq('slug', slug)
      .eq('published', true)
      .is('deleted_at', null)
      .maybeSingle();

    if (fetchErr || !post) {
      return NextResponse.json(
        { slug, views: 0, pendingMigration: Boolean(fetchErr) },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const nextViews = (typeof post.views === 'number' ? post.views : 0) + 1;
    const { error: updateErr } = await adminClient
      .from('blog_posts')
      .update({ views: nextViews })
      .eq('id', post.id);

    if (updateErr) {
      return NextResponse.json({ slug, views: post.views || 0 }, { headers: { 'Cache-Control': 'no-store' } });
    }

    return NextResponse.json({ slug, views: nextViews }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error: unknown) {
    console.error('[Blog Views POST] Error:', error);
    return NextResponse.json({ error: formatFriendlyError(error) }, { status: 500 });
  }
}
