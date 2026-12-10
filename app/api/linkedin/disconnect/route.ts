import { NextRequest, NextResponse } from 'next/server';
import { verifyAuthAndRole, formatFriendlyError } from '@/lib/security';
import { disconnectLinkedInAccount } from '@/lib/linkedin';

export async function POST(request: NextRequest) {
  try {
    const auth = await verifyAuthAndRole(request, ['admin']);
    if (!auth.authorized) {
      return NextResponse.json(
        { success: false, error: auth.error || 'Access denied.' },
        { status: auth.status || 401 },
      );
    }

    await disconnectLinkedInAccount();
    return NextResponse.json({ success: true, message: 'LinkedIn account disconnected.' });
  } catch (error: unknown) {
    console.error('[LinkedIn Disconnect] Error:', error);
    return NextResponse.json(
      { success: false, error: formatFriendlyError(error) },
      { status: 500 },
    );
  }
}
