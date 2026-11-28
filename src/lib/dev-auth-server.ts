import { createClient } from '@supabase/supabase-js';
import {
  getDevBypassEmail,
  getDevBypassPassword,
  isDevAuthBypassEnabledServer,
} from '@/lib/dev-mode';
import { getSupabaseAdminKey, getSupabaseUrl } from '@/lib/supabase/keys';

function createAdminClient() {
  const supabaseUrl = getSupabaseUrl();
  const serviceRoleKey = getSupabaseAdminKey();

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      'Missing Supabase admin env vars (SUPABASE_URL/NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY/SUPABASE_SERVICE_ROLE_KEY)'
    );
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

async function findUserByEmail(email: string) {
  const admin = createAdminClient();
  const target = email.toLowerCase();
  let page = 1;
  const perPage = 200;

  while (true) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
    if (error) throw error;
    const users = data?.users ?? [];
    const match = users.find((user) => (user.email || '').toLowerCase() === target);
    if (match) return match;
    if (users.length < perPage) return null;
    page += 1;
  }
}

async function ensureProfileRow(userId: string, email: string) {
  const admin = createAdminClient();
  const { data: existing, error: existingError } = await admin
    .from('profiles')
    .select('id')
    .eq('id', userId)
    .maybeSingle();

  if (existingError && existingError.code !== 'PGRST116') {
    throw existingError;
  }

  if (existing) return;

  const { error: insertIdOnlyError } = await admin
    .from('profiles')
    .insert({ id: userId });

  if (!insertIdOnlyError || insertIdOnlyError.code === '23505') {
    return;
  }

  const message = String(insertIdOnlyError.message || '');
  const emailRequired =
    message.includes('null value in column "email"') ||
    message.includes('violates not-null constraint');

  if (emailRequired) {
    const { error: insertWithEmailError } = await admin
      .from('profiles')
      .insert({ id: userId, email });
    if (insertWithEmailError && insertWithEmailError.code !== '23505') {
      throw insertWithEmailError;
    }
    return;
  }

  throw insertIdOnlyError;
}

export async function ensureDevAuthUser() {
  if (!isDevAuthBypassEnabledServer()) {
    return null;
  }

  const admin = createAdminClient();
  const email = getDevBypassEmail();
  const password = getDevBypassPassword();

  let user = await findUserByEmail(email);

  if (!user) {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: 'Local User' },
    });
    if (error || !data?.user) {
      throw error ?? new Error('Failed to create local bypass user');
    }
    user = data.user;
  } else {
    const { error } = await admin.auth.admin.updateUserById(user.id, { password });
    if (error) {
      throw error;
    }
  }

  await ensureProfileRow(user.id, email);

  return { id: user.id, email };
}
