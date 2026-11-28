import { z } from 'zod';
import {
  getSupabaseAdminKey,
  getSupabasePublishableKey,
  getSupabaseUrl,
} from '@/lib/supabase/keys';

const openAiEnvSchema = z.object({
  OPENAI_API_KEY: z.string().min(1, 'OPENAI_API_KEY is missing'),
});

const stripeEnvSchema = z.object({
  STRIPE_SECRET_KEY: z.string().min(1, 'STRIPE_SECRET_KEY is missing'),
  STRIPE_WEBHOOK_SECRET: z.string().min(1, 'STRIPE_WEBHOOK_SECRET is missing'),
});

/**
 * Validates server env. OpenAI is only required when the operator's key is used
 * (credits mode); in BYOK mode each user supplies their own key.
 */
export function validateEnv(options?: { requireStripe?: boolean; requireOpenAI?: boolean }) {
  const supabaseUrl = getSupabaseUrl();
  const publishableKey = getSupabasePublishableKey();
  const adminKey = getSupabaseAdminKey();

  if (!supabaseUrl) {
    throw new Error(
      'Missing Supabase URL. Set SUPABASE_URL or NEXT_PUBLIC_SUPABASE_URL.'
    );
  }

  if (!publishableKey) {
    throw new Error(
      'Missing Supabase publishable key. Set NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or legacy NEXT_PUBLIC_SUPABASE_ANON_KEY).'
    );
  }

  if (!adminKey) {
    throw new Error(
      'Missing Supabase admin key. Set SUPABASE_SECRET_KEY (or legacy SUPABASE_SERVICE_ROLE_KEY).'
    );
  }

  if (options?.requireOpenAI) {
    const openAiResult = openAiEnvSchema.safeParse(process.env);
    if (!openAiResult.success) {
      console.error('Invalid OpenAI environment variables:', openAiResult.error.flatten().fieldErrors);
      throw new Error('Missing required OpenAI environment variables');
    }
  }

  if (options?.requireStripe) {
    const stripeResult = stripeEnvSchema.safeParse(process.env);
    if (!stripeResult.success) {
      console.error(
        'Invalid Stripe environment variables:',
        stripeResult.error.flatten().fieldErrors
      );
      throw new Error('Missing required Stripe environment variables');
    }
  }

  return {
    supabaseUrl,
    publishableKey,
    adminKey,
  };
}
