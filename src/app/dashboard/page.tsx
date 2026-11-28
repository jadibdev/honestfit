import { createServerClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import DashboardClient from '@/components/DashboardClient';
import { headers } from 'next/headers';
import { isDevAuthBypassEnabledServer, isE2EAuthBypassAllowed } from '@/lib/dev-mode';

export default async function DashboardPage() {
  const supabase = await createServerClient();
  const headersList = await headers();
  const isE2EBypass = isE2EAuthBypassAllowed(headersList.get('x-e2e-bypass'));

  // getUser() checks the token with Supabase Auth. getSession() only reads the cookie,
  // which the server must not trust.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && !isE2EBypass && !isDevAuthBypassEnabledServer()) {
    redirect('/login');
  }

  return <DashboardClient />;
}
