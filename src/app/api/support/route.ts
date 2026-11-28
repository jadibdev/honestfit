import { createServerClient } from '@/lib/supabase/server';
import { createClient } from '@supabase/supabase-js';
import { getSupabaseAdminKey, getSupabaseUrl } from '@/lib/supabase/keys';
import { safeErrorMessage } from '@/lib/ai/redact';
import { NextRequest, NextResponse } from 'next/server';
import { isResendConfigured } from '@/lib/integrations';
import { z } from 'zod';
import { headers } from 'next/headers';
import { standardRatelimit } from '@/lib/ratelimit';
import { enforceRateLimit } from '@/lib/ratelimit-response';
import { getClientIp } from '@/lib/client-ip';
import { sanitizeInput } from '@/lib/utils';

// Validation Schema
const ticketSchema = z.object({
    subject: z.string().min(1, 'Subject is required'),
    message: z.string().min(1, 'Message is required'),
    type: z.enum(['support', 'bug', 'feedback']),
});

export async function POST(req: NextRequest) {
    // Rate limit (fails closed when Redis is unavailable in hosted mode)
    const limited = await enforceRateLimit(standardRatelimit, getClientIp(await headers()));
    if (limited) return limited;

    try {
        const supabase = await createServerClient();

        // Check Authentication (Optional: Allow anon if needed, but for now strict)
        const { data: { user }, error: authError } = await supabase.auth.getUser();

        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await req.json();
        const result = ticketSchema.safeParse(body);

        if (!result.success) {
            return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
        }

        const { subject: rawSubject, message: rawMessage, type } = result.data;
        const subject = sanitizeInput(rawSubject);
        const message = sanitizeInput(rawMessage);

        // Inserted with the service role: users can't insert tickets directly
        // (migration 20261127000000), so this route's rate limit can't be bypassed.
        const supabaseAdmin = createClient(getSupabaseUrl(), getSupabaseAdminKey(), {
            auth: { autoRefreshToken: false, persistSession: false },
        });
        const { error: dbError } = await supabaseAdmin
            .from('support_tickets')
            .insert({
                user_id: user.id,
                subject,
                message,
                type,
            });

        if (dbError) {
            console.error('Support ticket insert failed:', dbError.code);
            return NextResponse.json({ error: 'Database error' }, { status: 500 });
        }

        // --- Send Admin Notification (Resend) ---
        if (isResendConfigured() && process.env.ADMIN_EMAIL) {
            try {
                const { sendSupportEmail } = await import('@/lib/email');
                await sendSupportEmail({
                    subject,
                    message,
                    type,
                    userEmail: user.email || 'unknown',
                    userId: user.id,
                    adminEmail: process.env.ADMIN_EMAIL
                });
            } catch (emailError) {
                // Don't fail the request if email fails, just log it
                console.error('Failed to send admin email:', safeErrorMessage(emailError));
            }
        }

        return NextResponse.json({ success: true });

    } catch (error) {
        console.error('Support API error:', safeErrorMessage(error));
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
