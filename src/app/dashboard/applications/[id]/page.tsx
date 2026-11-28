import { createServerClient } from '@/lib/supabase/server';
import { createClient } from '@supabase/supabase-js';
import { CredibilityLayout } from '@/components/credibility/CredibilityLayout';
import { notFound, redirect } from 'next/navigation';
import { GeneratedApplication } from '@/lib/types';
import { ensureDevAuthUser } from '@/lib/dev-auth-server';
import { isDevAuthBypassEnabledServer } from '@/lib/dev-mode';
import { getSupabaseAdminKey, getSupabaseUrl } from '@/lib/supabase/keys';
import { isCreditsMode } from '@/lib/billing-mode';

interface PageProps {
    params: Promise<{ id: string }>;
}

export default async function ApplicationDetailsPage({ params }: PageProps) {
    const { id } = await params;
    const supabase = await createServerClient();

    // getUser() checks the token with Supabase Auth; getSession() only reads the cookie.
    const {
        data: { user },
    } = await supabase.auth.getUser();

    let userId = user?.id ?? null;
    let dbClient: any = supabase;

    if (!userId && isDevAuthBypassEnabledServer()) {
        const bypassUser = await ensureDevAuthUser();
        userId = bypassUser?.id ?? null;

        if (userId) {
            const supabaseUrl = getSupabaseUrl();
            const serviceRoleKey = getSupabaseAdminKey();
            if (!supabaseUrl || !serviceRoleKey) {
                throw new Error(
                    'Missing Supabase admin env vars for local auth bypass.'
                );
            }
            dbClient = createClient(supabaseUrl, serviceRoleKey);
        }
    }

    if (!userId) {
        redirect('/login');
    }

    // Fetch application
    const { data: application, error } = await dbClient
        .from('applications')
        .select('*')
        .eq('id', id)
        .eq('user_id', userId)
        .single();

    if (error || !application) {
        notFound();
    }

    // Fetch profile for template gating
    const { data: profile } = await dbClient
        .from('profiles')
        .select('generation_count, generations_remaining, credits, stripe_customer_id')
        .eq('id', userId)
        .single();

    // In BYOK mode every template is unlocked; template gating only applies to credits mode.
    const isPaidUser = !isCreditsMode() || ((profile?.generations_remaining || 0) + (profile?.credits || 0)) > 0 || !!profile?.stripe_customer_id;

    // Transform DB data to GeneratedApplication type
    let parsedContent = application.resume_content;
    if (typeof parsedContent === 'string') {
        try {
            parsedContent = JSON.parse(parsedContent);
        } catch { /* ignore */ }
    }

    let parsedCoverLetter = application.cover_letter_content;
    if (typeof parsedCoverLetter === 'string') {
        try {
            parsedCoverLetter = JSON.parse(parsedCoverLetter);
        } catch { /* ignore */ }
    }

    const appData: GeneratedApplication = {
        content: parsedContent,
        coverLetter: parsedCoverLetter,
        jobTitle: application.job_title,
        companyName: application.company_name,
        original_resume_text: application.original_resume_text,
        analysis: application.analysis_data
    };

    return <CredibilityLayout application={appData} applicationId={id} isPaidUser={isPaidUser} />;
}
