import { NextRequest, NextResponse } from 'next/server';
import { isResendConfigured } from '@/lib/integrations';
import { safeErrorMessage } from '@/lib/ai/redact';
import { isAuthorizedWebhook, readWebhookSecret } from '@/lib/webhook-auth';

/**
 * Supabase database webhook (auth.users INSERT) that sends a welcome email.
 *
 * Fails closed: it does nothing unless SUPABASE_WEBHOOK_SECRET and
 * RESEND_API_KEY are both set, and the caller sends the secret in the
 * `x-webhook-secret` header (or `Authorization: Bearer <secret>`).
 * The secret is no longer accepted as a query parameter, which ends up in logs.
 */
export async function POST(req: NextRequest) {
    const expected = process.env.SUPABASE_WEBHOOK_SECRET;
    if (!expected || !isResendConfigured()) {
        return NextResponse.json({ error: 'Welcome email is not configured' }, { status: 503 });
    }

    if (!isAuthorizedWebhook(readWebhookSecret(req.headers), expected)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const payload = await req.json().catch(() => null);
        const record = payload?.record;
        if (!record || typeof record.email !== 'string' || !record.email) {
            return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
        }

        const meta = record.raw_user_meta_data || {};
        const name: string = meta.full_name || meta.name || meta.first_name || 'Friend';
        const firstName = String(name).split(' ')[0] || 'Friend';

        const { sendWelcomeEmail } = await import('@/lib/email');
        const { error } = await sendWelcomeEmail({ email: record.email, firstName });

        if (error) {
            console.error('Welcome email failed:', safeErrorMessage(error));
            return NextResponse.json({ error: 'Error sending email' }, { status: 502 });
        }

        return NextResponse.json({ sent: true });
    } catch (err) {
        console.error('Welcome webhook error:', safeErrorMessage(err));
        return NextResponse.json({ error: 'Server error' }, { status: 500 });
    }
}
