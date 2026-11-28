import { Resend } from 'resend';
import { isResendConfigured } from '@/lib/integrations';
import { getSiteUrl } from '@/lib/site-url';
import { SITE } from '@/lib/site';

// Email is optional: it is sent only when RESEND_API_KEY and EMAIL_FROM are set
// (EMAIL_FROM must be on a domain verified in Resend, e.g. "App <hello@example.com>").
let client: Resend | null = null;
function getResend(): Resend {
    client ??= new Resend(process.env.RESEND_API_KEY);
    return client;
}

function escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] as string);
}

function sender(label?: string): string {
    const from = process.env.EMAIL_FROM as string;
    if (!label) return from;
    // "Name <addr>" -> "Name Support <addr>"; a bare address gets the label as its name.
    const match = from.match(/^(.*)<(.+)>\s*$/);
    if (!match) return `${label} <${from}>`;
    const [, name = '', address = ''] = match;
    return `${name.trim()} ${label} <${address}>`.trim();
}

interface WelcomeEmailParams {
    email: string;
    firstName: string;
}

interface SupportEmailParams {
    subject: string;
    message: string;
    type: 'support' | 'bug' | 'feedback';
    userEmail: string;
    userId: string;
    adminEmail: string;
}

export async function sendWelcomeEmail({ email, firstName }: WelcomeEmailParams) {
    if (!isResendConfigured()) {
        console.warn('Email is not configured (RESEND_API_KEY and EMAIL_FROM). Skipping email.');
        return { error: 'Email not configured' };
    }

    try {
        const { data, error } = await getResend().emails.send({
            from: sender(),
            to: email,
            subject: `Welcome to ${SITE.name}`,
            html: `
                <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
                    <h1 style="color: #10B981;">Welcome to ${SITE.name}, ${escapeHtml(firstName)}!</h1>
                    <p>${SITE.name} tailors your real experience to each job and flags anything it can't back up.</p>

                    <h3>Getting started</h3>
                    <ol>
                        <li><strong>Add your API key</strong> in Settings. It stays in your browser.</li>
                        <li><strong>Upload your resume</strong> and paste a job description.</li>
                        <li><strong>Review the result</strong>, including the honesty warnings, before you send it.</li>
                    </ol>

                    <p>
                        <a href="${getSiteUrl()}/dashboard" style="background-color: #10B981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">
                            Go to your dashboard
                        </a>
                    </p>

                    <p style="margin-top: 30px; font-size: 14px; color: #666;">
                        Questions or bugs? Open an issue: <a href="${SITE.issuesUrl}">${SITE.issuesUrl}</a>
                    </p>
                </div>
            `
        });

        if (error) {
            console.error('Resend Error:', error);
            return { error };
        }

        return { success: true, data };
    } catch (error) {
        console.error('Email Service Error:', error);
        return { error };
    }
}

export async function sendSupportEmail({ subject, message, type, userEmail, userId, adminEmail }: SupportEmailParams) {
    if (!isResendConfigured()) {
        console.warn('Email is not configured (RESEND_API_KEY and EMAIL_FROM). Skipping email.');
        return { error: 'Email not configured' };
    }

    try {
        const { data, error } = await getResend().emails.send({
            from: sender('Support'),
            to: adminEmail,
            replyTo: userEmail,
            subject: `[${type.toUpperCase()}] ${subject}`,
            text: `New Ticket from: ${userEmail} (ID: ${userId})\n\nMessage:\n${message}\n\n--\nView in Supabase: https://supabase.com/dashboard/project/_/editor/29497`,
        });

        if (error) {
            console.error('Resend Error:', error);
            return { error };
        }

        return { success: true, data };
    } catch (error) {
        console.error('Email Service Error:', error);
        return { error };
    }
}
