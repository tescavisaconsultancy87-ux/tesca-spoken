import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import crypto from 'node:crypto';
import { verifyAuthAndRole, checkRateLimit, formatFriendlyError, getClientIp } from '@/lib/security';
import { ensureDailyAutoBlog } from '@/lib/autoBlog';

function getAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!supabaseUrl || !serviceRoleKey) return null;
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

function timingSafeMatch(aStr: string, bStr: string): boolean {
  if (!aStr || !bStr) return false;
  const a = Buffer.from(aStr);
  const b = Buffer.from(bStr);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function hasValidCronSecret(request: NextRequest): boolean {
  // 1. Cloudflare internal scheduled() cron token (stripped from external requests in worker.mjs)
  const internalExpected = (globalThis as { __TESCA_INTERNAL_CRON_TOKEN?: string }).__TESCA_INTERNAL_CRON_TOKEN || '';
  const internalCandidate = request.headers.get('x-internal-cron-token') || '';
  if (internalExpected && timingSafeMatch(internalCandidate, internalExpected)) {
    return true;
  }

  // 2. External CRON_SECRET (for GitHub Actions / manual curl / external schedulers)
  const configured = process.env.CRON_SECRET || '';
  if (!configured) return false;
  const headerSecret = request.headers.get('x-cron-secret') || '';
  const authHeader = request.headers.get('authorization') || '';
  const bearerSecret = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const candidate = headerSecret || bearerSecret;
  return timingSafeMatch(candidate, configured);
}

async function handleAutoPublish(request: NextRequest, force = false) {
  const ip = getClientIp(request);
  const rateCheck = checkRateLimit(ip, 15, 60000);
  if (!rateCheck.success) {
    return NextResponse.json({ error: 'Too many requests.' }, { status: 429 });
  }

  const cronAuthorized = hasValidCronSecret(request);
  if (!cronAuthorized) {
    const auth = await verifyAuthAndRole(request, ['admin']);
    if (!auth.authorized) {
      return NextResponse.json({ error: auth.error || 'Access denied.' }, { status: auth.status || 401 });
    }
  }

  const adminClient = getAdminClient();
  if (!adminClient) {
    return NextResponse.json({ error: 'Server database configuration missing.' }, { status: 500 });
  }

  const result = await ensureDailyAutoBlog(adminClient, {
    force: !cronAuthorized && force,
    skipMemoryCache: true,
  });

  return NextResponse.json(result, {
    status: result.created ? 201 : 200,
    headers: { 'Cache-Control': 'no-store' },
  });
}

export async function GET(request: NextRequest) {
  try {
    return await handleAutoPublish(request, false);
  } catch (error: unknown) {
    console.error('[Blog Auto-Publish GET] Error:', error);
    return NextResponse.json({ error: formatFriendlyError(error) }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    let force = false;
    try {
      const body = await request.json();
      force = body?.force === true;
    } catch {
      // Optional JSON body
    }
    return await handleAutoPublish(request, force);
  } catch (error: unknown) {
    console.error('[Blog Auto-Publish POST] Error:', error);
    return NextResponse.json({ error: formatFriendlyError(error) }, { status: 500 });
  }
}
