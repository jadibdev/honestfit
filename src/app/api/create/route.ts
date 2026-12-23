import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { checkEntitlement } from '@/lib/pricing';
import { freeCapResponse, takeFreeRequest } from '@/lib/free-tier';
import { getBillingMode } from '@/lib/billing-mode';
import { GenerateResponseSchema } from '@/lib/schemas';
import { DbProfile } from '@/lib/types';
import { kv } from '@vercel/kv';
import { headers } from 'next/headers';
import { parsePdf } from '@/lib/pdf';
import { ipCreateRatelimit as ipRatelimit, userCreateRatelimit as userGenerationRatelimit } from '@/lib/ratelimit';
import { enforceRateLimit } from '@/lib/ratelimit-response';
import { getClientIp } from '@/lib/client-ip';
import { validateEnv } from '@/lib/env';
import { mapAiError, resolveAiConfig } from '@/lib/ai/byok';
import { safeErrorMessage } from '@/lib/ai/redact';
import { isKvConfigured } from '@/lib/kv';
import { logger } from '@/lib/logger';
import { PublicError, errorResponse } from '@/lib/http-errors';
import { shouldSaveHistory } from '@/lib/privacy';
import { getSupabaseAdminKey, getSupabasePublishableKey, getSupabaseUrl } from '@/lib/supabase/keys';

// allow max duration for generation
export const maxDuration = 60;

// --- CONFIGURATION ---
import { APP_CONFIG, getMaxStoredApplications } from '@/lib/config';

const COMPANY_PLACEHOLDER_PATTERNS: RegExp[] = [
    /^acme(?:\s+inc\.?)?$/i,
    /^a[\s\-\.]*c[\s\-\.]*m[\s\-\.]*e(?:\s+inc\.?)?$/i,
    /^example(?:\s+(?:inc|corp|co\.?|company))?$/i,
    /^company\s*name$/i,
    /^unknown\s*company$/i,
    /^n\/?a$/i,
    /^tbd$/i,
    /^to\s+be\s+determined$/i,
];

function normalizeCompanyValue(value: unknown): string {
    if (typeof value !== 'string') return '';
    return value.replace(/\s+/g, ' ').replace(/^['"`]+|['"`]+$/g, '').trim();
}

function isPlaceholderCompany(value: unknown): boolean {
    const normalized = normalizeCompanyValue(value);
    if (!normalized) return true;
    return COMPANY_PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(normalized));
}

function extractExplicitCompanyFromJobDescription(jobDescription: string): string {
    const explicitPatterns = [
        /(?:^|\n)\s*(?:company|employer|organization|organisation)\s*[:\-]\s*([^\n]{2,120})/i,
        /(?:^|\n)\s*about\s+(?:the\s+)?company\s*[:\-]\s*([^\n]{2,120})/i,
    ];

    for (const pattern of explicitPatterns) {
        const match = jobDescription.match(pattern);
        if (!match?.[1]) continue;
        const candidate = normalizeCompanyValue(match[1]);
        if (candidate && !isPlaceholderCompany(candidate)) {
            return candidate;
        }
    }

    return '';
}

function resolvePersistedCompanyName(rawGeneratedCompany: unknown, jobDescription: string): string {
    const explicitCompany = extractExplicitCompanyFromJobDescription(jobDescription);
    if (explicitCompany) return explicitCompany;

    const generatedCompany = normalizeCompanyValue(rawGeneratedCompany);
    if (!isPlaceholderCompany(generatedCompany)) {
        return generatedCompany;
    }

    return '';
}

export async function POST(request: Request) {
    let generationLockKey: string | null = null;
    const kvEnabled = isKvConfigured();
    try {
        // --- 0. CONFIG + AI CREDENTIALS (headers only; cheap) ---
        const billingMode = getBillingMode();
        validateEnv({ requireStripe: false, requireOpenAI: billingMode === 'credits' });

        // The user's own key from request headers (never stored or logged).
        const aiResult = resolveAiConfig(request.headers, billingMode);
        if (!aiResult.ok) {
            return NextResponse.json({ error: aiResult.error }, { status: aiResult.status });
        }
        const ai = aiResult.config;

        // --- 1. IP RATE LIMIT (before auth and before reading the upload) ---
        const ip = getClientIp(await headers());
        const ipLimited = await enforceRateLimit(ipRatelimit, ip);
        if (ipLimited) return ipLimited;

        // --- 2. AUTH ---
        const cookieStore = await cookies();
        const supabase = createServerClient(
            getSupabaseUrl(),
            getSupabasePublishableKey(),
            {
                cookies: {
                    getAll() {
                        return cookieStore.getAll();
                    },
                    setAll(cookiesToSet) {
                        try {
                            cookiesToSet.forEach(({ name, value, options }) =>
                                cookieStore.set(name, value, options)
                            );
                        } catch {
                            // The `setAll` method was called from a Server Component.
                        }
                    },
                },
            }
        );

        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json(
                { error: 'Unauthorized: You must be logged in to generate documents.' },
                { status: 401 }
            );
        }

        // --- 3. USER RATE LIMIT ---
        const userLimited = await enforceRateLimit(
            userGenerationRatelimit,
            `user:${user.id}`,
            (w) => `You are generating too quickly. Please wait ${w} and try again.`
        );
        if (userLimited) return userLimited;

        // --- 4. ONE IN-FLIGHT GENERATION PER USER ---
        if (kvEnabled) {
            const candidateLockKey = `generation:lock:${user.id}`;
            const lockResult = await kv.set(candidateLockKey, '1', { nx: true, ex: 90 });
            if (lockResult !== 'OK') {
                logger.warn('Generation lock hit', { userId: user.id });
                return NextResponse.json(
                    { error: 'A generation is already in progress. Please wait for it to finish before starting another.' },
                    { status: 429, headers: { 'Retry-After': '90' } }
                );
            }
            generationLockKey = candidateLockKey;
        }

        // --- 5. STORAGE CAP (checked before spending any AI or parsing time) ---
        // Skipped when the user turned off history: nothing will be stored.
        const saveHistory = shouldSaveHistory(request.headers);
        const supabaseAdmin = createClient(getSupabaseUrl(), getSupabaseAdminKey(), {
            auth: { autoRefreshToken: false, persistSession: false },
        });
        if (saveHistory) {
            const maxStored = getMaxStoredApplications();
            const { count: storedCount, error: countError } = await supabaseAdmin
                .from('applications')
                .select('id', { count: 'exact', head: true })
                .eq('user_id', user.id);
            if (countError) {
                logger.error('Application count failed', { userId: user.id, code: countError.code });
                return NextResponse.json({ error: 'Service temporarily unavailable. Please try again later.' }, { status: 503 });
            }
            if ((storedCount ?? 0) >= maxStored) {
                return NextResponse.json(
                    {
                        error: `You have reached the limit of ${maxStored} saved applications. Delete your saved data in Settings, or turn off saving history, to continue.`,
                    },
                    { status: 409 }
                );
            }
        }

        // --- 6. READ + VALIDATE INPUT ---
        const formData = await request.formData();
        const file = formData.get('resume') as File | null;
        const resumeTextInputRaw = formData.get('resumeText');
        const resumeTextInput =
            typeof resumeTextInputRaw === 'string' ? resumeTextInputRaw : null;
        const jobDescription = formData.get('jobDescription') as string | null;

        if ((!file && !resumeTextInput) || !jobDescription) {
            return NextResponse.json(
                { error: 'Missing resume input or job description' },
                { status: 400 }
            );
        }

        if (jobDescription.length > 50000) {
            return NextResponse.json(
                { error: 'Job description too long (max 50,000 characters)' },
                { status: 400 }
            );
        }

        // --- BILLING PRE-CHECK (operator's key only) ---
        let hasFreeRun = false;
        if (ai.source === 'operator') {
            const { data: rawProfile } = await supabase
                .from('profiles')
                .select('generation_count, generations_remaining, credits')
                .eq('id', user.id)
                .single();

            const { hasAccess, isGenerationDeduction } = checkEntitlement(rawProfile as DbProfile | null, billingMode);
            if (!hasAccess) {
                return NextResponse.json(
                    { error: 'Your generation balance is empty. Please get more job applications to continue.' },
                    { status: 403 }
                );
            }
            hasFreeRun = !isGenerationDeduction;
        }

        let resumeText = '';
        if (file) {
            // 1. Validate File Size
            if (file.size > APP_CONFIG.UPLOAD.MAX_FILE_SIZE) {
                return NextResponse.json(
                    { error: 'File size exceeds 5MB limit' },
                    { status: 400 }
                );
            }

            // 2. Validate File Type
            if (!APP_CONFIG.UPLOAD.ALLOWED_MIME_TYPES.includes(file.type)) {
                return NextResponse.json(
                    { error: 'Invalid file type. Only PDF and TXT are allowed.' },
                    { status: 400 }
                );
            }

            if (file.type === 'application/pdf') {
                const arrayBuffer = await file.arrayBuffer();
                const buffer = Buffer.from(arrayBuffer);
                resumeText = await parsePdf(buffer);
            } else {
                resumeText = await file.text();
            }
        } else {
            resumeText = (resumeTextInput || '').trim();
        }

        if (!resumeText) {
            return NextResponse.json(
                { error: 'Resume text is empty. Please upload a resume again.' },
                { status: 400 }
            );
        }

        if (resumeText.length > 250000) {
            return NextResponse.json(
                { error: 'Resume text too long (max 250,000 characters)' },
                { status: 400 }
            );
        }

        // --- BILLING CHARGE (operator's key only; atomic, service-role-only RPC) ---
        let chargedBucket: string | null = null;

        if (ai.source === 'operator') {
            // Over the daily cap, a limit of 0 makes the RPC charge the paid balance, if there is one.
            const freeAllowed = hasFreeRun && (await takeFreeRequest());
            const { data: charged, error: rpcError } = await supabaseAdmin.rpc('increment_usage', {
                row_user_id: user.id,
                free_limit: freeAllowed ? APP_CONFIG.LIMITS.FREE_LIMIT : 0,
            });

            if (rpcError) {
                logger.error('Billing update failed', { userId: user.id, code: rpcError.code });
                return NextResponse.json({ error: 'Billing transaction failed. No credits deducted, please try again.' }, { status: 500 });
            }
            if (charged === 'none') {
                if (hasFreeRun && !freeAllowed) return freeCapResponse(billingMode);
                return NextResponse.json(
                    { error: 'Your generation balance is empty. Please get more job applications to continue.' },
                    { status: 403 }
                );
            }
            chargedBucket = String(charged);
        }

        // --- OPENAI CALL (Refactored to Service) ---

        let generatedData;
        try {
            // Signal for timeout handled inside the service if passed, 
            // but Next.js usually handles request timeouts. 
            // We pass a signal if needed, or rely on internal service timeout.
            const signal = AbortSignal.timeout(APP_CONFIG.LLM.TIMEOUT_MS);

            const { generateResume } = await import('@/lib/generator');
            generatedData = await generateResume({
                resumeText,
                jobDescription,
                ai,
                signal
            });

        } catch (genError: any) {
            console.error('[API] Generator Error:', safeErrorMessage(genError));
            
            // Refund exactly what was charged.
            if (chargedBucket) {
                const { error: restoreError } = await supabaseAdmin.rpc('restore_usage', {
                    row_user_id: user.id,
                    charged_bucket: chargedBucket,
                });
                if (restoreError) {
                    logger.error('Failed to restore usage after generator error', {
                        userId: user.id,
                        code: restoreError.code,
                    });
                }
            }

            const mapped = mapAiError(genError, ai.source);
            return NextResponse.json({ error: mapped.error }, { status: mapped.status });
        }


        const resolvedCompanyName = resolvePersistedCompanyName(generatedData.companyName, jobDescription);
        generatedData.companyName = resolvedCompanyName;

        const generatedCoverLetterCompany = normalizeCompanyValue(generatedData.coverLetter?.companyName);
        if (resolvedCompanyName) {
            generatedData.coverLetter.companyName = resolvedCompanyName;
        } else if (!isPlaceholderCompany(generatedCoverLetterCompany)) {
            generatedData.coverLetter.companyName = generatedCoverLetterCompany;
        } else {
            delete generatedData.coverLetter.companyName;
        }

        // --- PERSISTENCE (skipped when the user turned off history) ---
        if (!saveHistory) {
            // The resume text goes back only to its owner, so the result view can show the "before" version.
            return NextResponse.json({ ...generatedData, original_resume_text: resumeText, saved: false });
        }

        // Inserted with the service role: users can't insert applications directly
        // (migration 20261126000100), so the size checks and cap above can't be bypassed.
        const { data: insertedRow, error: dbError } = await supabaseAdmin
            .from('applications')
            .insert({
                user_id: user.id,
                job_description: jobDescription,
                job_title: generatedData.jobTitle || 'Job Application',
                company_name: generatedData.companyName || 'Unknown Company',
                resume_content: JSON.stringify(generatedData.content),
                cover_letter_content: generatedData.coverLetter,
                analysis_data: generatedData.analysis,
                original_resume_text: resumeText,
            })
            .select('id')
            .single();

        if (dbError) {
            logger.error('Application save failed', { userId: user.id, code: dbError.code });
        }

        return NextResponse.json({ ...generatedData, id: insertedRow?.id, saved: Boolean(insertedRow?.id) });
    } catch (error) {
        return errorResponse(error, '[API] create failed', 'Failed to generate documents. Please try again.');
    } finally {
        if (generationLockKey && kvEnabled) {
            try {
                await kv.del(generationLockKey);
            } catch (error) {
                logger.error('Failed to release generation lock', { generationLockKey, error });
            }
        }
    }
}
