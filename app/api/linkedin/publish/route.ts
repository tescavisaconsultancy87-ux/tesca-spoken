import { NextRequest, NextResponse } from 'next/server';
import {
  verifyAuthAndRole,
  checkRateLimit,
  formatFriendlyError,
  getClientIp,
} from '@/lib/security';
import { publishBlogIdToLinkedIn } from '@/lib/linkedin';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const rateCheck = checkRateLimit(`linkedin-publish:${ip}`, 10, 10 * 60 * 1000);
    if (!rateCheck.success) {
      return NextResponse.json({ success: false, error: 'Too many requests.' }, { status: 429 });
    }

    const auth = await verifyAuthAndRole(request, ['admin']);
    if (!auth.authorized) {
      return NextResponse.json(
        { success: false, error: auth.error || 'Access denied.' },
        { status: auth.status || 401 },
      );
    }

    const body = await request.json().catch(() => ({}));
    const blogId = typeof body?.blogId === 'string' ? body.blogId.trim() : '';
    if (!UUID_REGEX.test(blogId)) {
      return NextResponse.json(
        { success: false, error: 'Valid blogId is required.' },
        { status: 400 },
      );
    }

    const result = await publishBlogIdToLinkedIn(blogId);
    if (!result.ok) {
      const status = result.reauthRequired ? 401 : result.notConnected ? 400 : 502;
      return NextResponse.json({ success: false, ...result }, { status });
    }

    return NextResponse.json({ success: true, ...result });
  } catch (error: unknown) {
    console.error('[LinkedIn Publish] Error:', error);
    return NextResponse.json(
      { success: false, error: formatFriendlyError(error) },
      { status: 500 },
    );
  }
}
