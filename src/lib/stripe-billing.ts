import Stripe from 'stripe';
import { SupabaseClient } from '@supabase/supabase-js';

type ApplyResult =
  | { status: 'credited'; userId: string; generationsAdded: number }
  | { status: 'already_processed'; userId: string };

export async function applyCheckoutSessionCredit(
  supabase: SupabaseClient,
  session: Stripe.Checkout.Session
): Promise<ApplyResult> {
  const userId = session.client_reference_id || session.metadata?.user_id;
  if (!userId) {
    throw new Error('Missing user reference in checkout session');
  }

  const generationsToAdd = Number(session.metadata?.generations || '0');
  if (!Number.isFinite(generationsToAdd) || generationsToAdd <= 0) {
    throw new Error('Invalid generations metadata on checkout session');
  }

  const { error: purchaseError } = await supabase
    .from('purchases')
    .insert({
      user_id: userId,
      stripe_session_id: session.id,
      amount_total: session.amount_total,
    });

  if (purchaseError) {
    if (purchaseError.code === '23505') {
      return { status: 'already_processed', userId };
    }
    throw new Error(`Failed to record purchase: ${purchaseError.message}`);
  }

  const { error: creditError } = await supabase.rpc('add_generation_balance', {
    row_user_id: userId,
    generations_to_add: generationsToAdd,
    stripe_customer: session.customer ? String(session.customer) : null,
    user_email: session.customer_details?.email ?? session.customer_email ?? null,
  });

  if (creditError) {
    await supabase.from('purchases').delete().eq('stripe_session_id', session.id);
    throw new Error(`Failed to apply generation balance: ${creditError.message}`);
  }

  return { status: 'credited', userId, generationsAdded: generationsToAdd };
}

