import { NextRequest, NextResponse } from 'next/server';
import { verifyAuthAndRole, formatFriendlyError } from '@/lib/security';
import { getLinkedInStatusSummary } from '@/lib/linkedin';

export async function GET(request: NextRequest) {
  try {
    const auth = await verifyAuthAndRole(request, ['admin']);
    if (!auth.authorized) {
      return NextResponse.json(
        { error: auth.error || 'Access denied.' },
        { status: auth.status || 401 },
      );
    }

    const summary = await getLinkedInStatusSummary();
    return NextResponse.json(
      { success: true, ...summary },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error: unknown) {
    console.error('[LinkedIn Status] Error:', error);
    return NextResponse.json(
      { success: false, error: formatFriendlyError(error) },
      { status: 500 },
    );
  }
}
