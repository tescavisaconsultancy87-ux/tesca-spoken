import { NextRequest, NextResponse } from 'next/server';
import { verifyAuthAndRole, formatFriendlyError } from '@/lib/security';
import {
  buildAuthorizationUrl,
  createSignedOAuthStateCookie,
  getLinkedInConfig,
} from '@/lib/linkedin';

const OAUTH_STATE_COOKIE = 'linkedin_oauth_state';

function getSafeReturnUrl(request: NextRequest, requestedPath?: unknown): string {
  const host = (request.headers.get('host') || request.nextUrl.host || '').split(':')[0].toLowerCase();
  const isSubdomainAdmin = host === 'admin.tesca.co';
  const defaultPath = isSubdomainAdmin ? '/linkedin' : '/admin/linkedin';
  const allowedPaths = new Set(['/admin/linkedin', '/linkedin']);
  const safePath =
    typeof requestedPath === 'string' && allowedPaths.has(requestedPath)
      ? requestedPath
      : defaultPath;

  const proto =
    request.headers.get('x-forwarded-proto') ||
    request.nextUrl.protocol.replace(':', '') ||
    'https';
  const rawHost = request.headers.get('host') || request.nextUrl.host;
  return `${proto}://${rawHost}${safePath}`;
}

export async function POST(request: NextRequest) {
  try {
    const auth = await verifyAuthAndRole(request, ['admin']);
    if (!auth.authorized) {
      return NextResponse.json(
        { error: auth.error || 'Access denied.' },
        { status: auth.status || 401 },
      );
    }

    const cfg = getLinkedInConfig();
    if (!cfg.isConfigured) {
      return NextResponse.json(
        { error: 'LinkedIn environment variables are missing on the server.' },
        { status: 400 },
      );
    }

    let body: { returnPath?: unknown } = {};
    try {
      body = await request.json();
    } catch {
      // Optional JSON body
    }

    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    const rawState = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    const returnUrl = getSafeReturnUrl(request, body.returnPath);
    const signedCookieValue = await createSignedOAuthStateCookie(rawState, returnUrl);
    const authUrl = buildAuthorizationUrl(rawState);

    const response = NextResponse.json({ success: true, authUrl });

    const hostName = (request.headers.get('host') || request.nextUrl.host || '')
      .split(':')[0]
      .toLowerCase();
    const isTescaDomain = hostName === 'tesca.co' || hostName.endsWith('.tesca.co');
    const isSecure =
      request.headers.get('x-forwarded-proto') === 'https' ||
      request.nextUrl.protocol === 'https:' ||
      process.env.NODE_ENV === 'production';

    response.cookies.set(OAUTH_STATE_COOKIE, signedCookieValue, {
      path: '/',
      httpOnly: true,
      secure: isSecure,
      sameSite: 'lax',
      maxAge: 600,
      ...(isTescaDomain ? { domain: '.tesca.co' } : {}),
    });

    return response;
  } catch (error: unknown) {
    console.error('[LinkedIn Connect] Error:', error);
    return NextResponse.json({ error: formatFriendlyError(error) }, { status: 500 });
  }
}
