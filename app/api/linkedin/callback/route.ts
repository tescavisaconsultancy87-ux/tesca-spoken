import { NextRequest, NextResponse } from 'next/server';
import { completeLinkedInOAuth, verifyOAuthStateCookie } from '@/lib/linkedin';

const OAUTH_STATE_COOKIE = 'linkedin_oauth_state';

function sanitizeReturnTarget(candidate: string | undefined, fallbackOrigin: string): URL {
  const fallback = new URL('/admin/linkedin', fallbackOrigin);
  if (!candidate) return fallback;
  try {
    const parsed = new URL(candidate);
    const host = parsed.hostname.toLowerCase();
    const isAllowedHost =
      host === 'tesca.co' ||
      host.endsWith('.tesca.co') ||
      host === 'localhost' ||
      host === '127.0.0.1';
    const isAllowedPath = parsed.pathname === '/admin/linkedin' || parsed.pathname === '/linkedin';
    if (isAllowedHost && isAllowedPath) {
      return parsed;
    }
  } catch {
    // Ignore malformed returnUrl
  }
  return fallback;
}

function redirectWithClearedCookie(target: URL, isTescaDomain: boolean): NextResponse {
  const res = NextResponse.redirect(target, 302);
  res.cookies.delete(OAUTH_STATE_COOKIE);
  if (isTescaDomain) {
    res.cookies.set(OAUTH_STATE_COOKIE, '', {
      path: '/',
      domain: '.tesca.co',
      maxAge: 0,
    });
  }
  return res;
}

export async function GET(request: NextRequest) {
  const hostName = (request.headers.get('host') || request.nextUrl.host || '')
    .split(':')[0]
    .toLowerCase();
  const isTescaDomain = hostName === 'tesca.co' || hostName.endsWith('.tesca.co');

  const oauthError = request.nextUrl.searchParams.get('error');
  const oauthErrorDesc = request.nextUrl.searchParams.get('error_description');
  const code = request.nextUrl.searchParams.get('code');
  const state = request.nextUrl.searchParams.get('state');
  const signedCookie = request.cookies.get(OAUTH_STATE_COOKIE)?.value;

  const stateCheck = await verifyOAuthStateCookie(signedCookie, state);
  const target = sanitizeReturnTarget(stateCheck.returnUrl, request.nextUrl.origin);

  if (oauthError) {
    const msg = oauthErrorDesc || oauthError || 'LinkedIn authorization was cancelled.';
    target.searchParams.set('li_error', msg.slice(0, 180));
    return redirectWithClearedCookie(target, isTescaDomain);
  }

  if (!stateCheck.valid || !code) {
    target.searchParams.set(
      'li_error',
      'Invalid or expired OAuth state. Please try connecting LinkedIn again.',
    );
    return redirectWithClearedCookie(target, isTescaDomain);
  }

  try {
    const result = await completeLinkedInOAuth(code);
    target.searchParams.set('li_connected', '1');
    target.searchParams.set('li_name', result.memberName);
    return redirectWithClearedCookie(target, isTescaDomain);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to verify LinkedIn account.';
    console.error('[LinkedIn Callback] Error:', msg);
    target.searchParams.set('li_error', msg.slice(0, 200));
    return redirectWithClearedCookie(target, isTescaDomain);
  }
}
