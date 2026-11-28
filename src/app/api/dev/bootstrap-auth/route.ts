import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { ensureDevAuthUser } from '@/lib/dev-auth-server';
import { isDevAuthBypassEnabledServer } from '@/lib/dev-mode';

function isLocalHost(host: string | null) {
  if (!host) return false;
  return (
    host.includes('localhost') ||
    host.startsWith('127.0.0.1') ||
    host.startsWith('[::1]')
  );
}

export async function POST() {
  if (!isDevAuthBypassEnabledServer()) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const host = (await headers()).get('host');
  if (!isLocalHost(host)) {
    return NextResponse.json(
      { error: 'Local auth bypass is only allowed on localhost.' },
      { status: 403 }
    );
  }

  try {
    const user = await ensureDevAuthUser();
    if (!user) {
      return NextResponse.json({ error: 'Local auth bypass is disabled.' }, { status: 403 });
    }
    return NextResponse.json({ id: user.id, email: user.email });
  } catch (error: any) {
    console.error('Local auth bootstrap failed:', error);
    const rawMessage = String(error?.message || '');
    const message =
      rawMessage.includes('Legacy API keys are disabled') ||
      rawMessage.includes('Invalid API key')
        ? 'Supabase API key is invalid. Update .env.local with NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY and SUPABASE_SECRET_KEY from Supabase API settings.'
        : rawMessage || 'Failed to bootstrap local auth user.';
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
