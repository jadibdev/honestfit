
import { NextResponse } from 'next/server';
import { MatchAnalysisSchema } from '@/lib/schemas';
import { createServerClient } from '@/lib/supabase/server';
import { parsePdf } from '@/lib/pdf';
import { checkEntitlement, paidBalance } from '@/lib/pricing';
import { freeCapResponse, takeFreeRequest } from '@/lib/free-tier';
import { DbProfile } from '@/lib/types';
import { headers } from 'next/headers';
import { kv } from '@vercel/kv';
import { APP_CONFIG } from '@/lib/config';
import { analysisModel, createAiClient, mapAiError, resolveAiConfig } from '@/lib/ai/byok';
import { safeErrorMessage } from '@/lib/ai/redact';
import { isKvConfigured } from '@/lib/kv';
import { getBillingMode } from '@/lib/billing-mode';
import { PublicError, errorResponse } from '@/lib/http-errors';

// PDF parsing (unpdf / pdf.js) needs the Node.js runtime
export const runtime = 'nodejs';

import { ipAnalyzeRatelimit as ipRatelimit, userAnalyzeRatelimit } from '@/lib/ratelimit';
import { enforceRateLimit } from '@/lib/ratelimit-response';
import { getClientIp } from '@/lib/client-ip';

export async function POST(req: Request) {
    let analyzeLockKey: string | null = null;
    const kvEnabled = isKvConfigured();
    const supabase = await createServerClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return new NextResponse('Unauthorized', { status: 401 });
    }

    const billingMode = getBillingMode();
    const aiResult = resolveAiConfig(req.headers, billingMode);
    if (!aiResult.ok) {
        return NextResponse.json({ error: aiResult.error }, { status: aiResult.status });
    }
    const ai = aiResult.config;

    try {
        const ip = getClientIp(await headers());

        // IP limiter, then per-user anti-spam limiter. Both fail closed.
        const ipLimited = await enforceRateLimit(ipRatelimit, ip);
        if (ipLimited) return ipLimited;

        const userLimited = await enforceRateLimit(
            userAnalyzeRatelimit,
            `user:${user.id}`,
            (w) => `You are analyzing too quickly. Please wait ${w} and try again.`
        );
        if (userLimited) return userLimited;

        // One in-flight analysis per user to stop burst stacks.
        if (kvEnabled) {
            const candidateLockKey = `analyze:lock:${user.id}`;
            const lockResult = await kv.set(candidateLockKey, '1', { nx: true, ex: 60 });
            if (lockResult !== 'OK') {
                return NextResponse.json(
                    { error: 'A match analysis is already in progress. Please wait for it to finish before starting another.' },
                    { status: 429, headers: { 'Retry-After': '60' } }
                );
            }
            analyzeLockKey = candidateLockKey;
        }

        // --- BILLING PRE-CHECK (operator's key only) ---
        let isUnpaid = false;
        if (ai.source === 'operator') {
            const { data: rawProfile } = await supabase
                .from('profiles')
                .select('generation_count, generations_remaining, credits')
                .eq('id', user.id)
                .single();

            const { hasAccess } = checkEntitlement(rawProfile as DbProfile | null, billingMode);
            if (!hasAccess) {
                return NextResponse.json(
                    { error: 'Your generation balance is empty. Please get more job applications to continue.' },
                    { status: 403 }
                );
            }
            isUnpaid = paidBalance(rawProfile as DbProfile | null) === 0;
        }

        const formData = await req.formData();
        const file = formData.get('resume') as File | null;
        const jobDescription = formData.get('jobDescription') as string | null;
        let resumeText = formData.get('resumeText') as string | null;

        if (!jobDescription) {
            return new NextResponse('Missing Job Description', { status: 400 });
        }

        if (jobDescription.length > 50000) {
            return NextResponse.json(
                { error: 'Job description too long (max 50,000 characters)' },
                { status: 400 }
            );
        }

        // Extract text from File if provided
        if (file) {
            if (file.size > APP_CONFIG.UPLOAD.MAX_FILE_SIZE) {
                return NextResponse.json(
                    { error: 'File size exceeds 5MB limit' },
                    { status: 400 }
                );
            }

            if (!APP_CONFIG.UPLOAD.ALLOWED_MIME_TYPES.includes(file.type)) {
                return NextResponse.json(
                    { error: 'Invalid file type. Only PDF and TXT are allowed.' },
                    { status: 400 }
                );
            }

            const arrayBuffer = await file.arrayBuffer();
            const buffer = Buffer.from(arrayBuffer);
            if (file.type === 'application/pdf') {
                resumeText = await parsePdf(buffer);
            } else {
                resumeText = buffer.toString('utf-8');
            }
        }

        if (!resumeText) {
            return new NextResponse('Missing Resume Text or File', { status: 400 });
        }

        // Analyses are never charged, so without a paid balance they count toward the daily cap.
        if (isUnpaid && !(await takeFreeRequest())) return freeCapResponse(billingMode);

        let completion;
        try {
            completion = await createAiClient(ai).chat.completions.create({
            model: analysisModel(ai),
            messages: [
                {
                    role: 'system',
                    content: `You are a brutually honest but FAIR Resume Screener.
          
          STEPS:
          1. **Determine Role Family**: Is the Resume Role roughly the same FUNCTION as the JD? (e.g. Sales vs Sales, Dev vs Dev).
          2. **Extract Functional Skills**: (e.g. Cold Calling, Python, Project Management, Clinical Protocols, Menu Planning).
          3. **Extract Domain Knowledge**: (e.g. ITAD, Fintech, Healthcare, Hardware, Culinary Arts).
          
          SCORING LOGIC:
          - **CRITICAL MISMATCH (Roles are different)**: 
            If Resume is Sales and JD is Engineering (or vice versa) -> **SCORE MAX 10.** (Hard Cap).
            
          - **FUNCTIONAL MATCH (Same Role, Different Industry)**:
            If Resume is Sales (SaaS) and JD is Sales (Hardware):
            - Value the transferable Functional Skills (Prospecting, Closing, CRM).
            - Penalize for missing Domain Knowledge (ITAD).
            - **Expect Score: 40-60**. (Do NOT cap at 10).
            - Mention the domain gap in the "Reason".
            
          - **PERFECT MATCH**: Same Role, Same Industry, Matching Skills -> **Score 80+**.
          
          Examples:
          - Sales Rep -> Rocket Engineer: Score 5 (Role Mismatch).
          - SaaS Sales -> Hardware Sales: Score 55 (Good Functional Match, Domain Gap).
          - React Dev -> React Dev: Score 90.
          
          Identify TOP 3 Missing Critical Skills (Prioritize Hard Skills first, then Domain gaps).
          
          OUTPUT FORMAT (JSON ONLY):
          {
            "score": number (0-100),
            "reason": "Concise explanation of the score",
            "isMatch": boolean (true if score > 50),
            "missingCriticalSkills": ["Skill 1", "Skill 2", "Skill 3"]
          }`
                },
                {
                    role: 'user',
                    content: `RESUME:\n${resumeText.substring(0, 3000)}\n\nJOB:\n${jobDescription.substring(0, 3000)}`
                }
            ],
            response_format: { type: 'json_object' }
        }, { signal: AbortSignal.timeout(APP_CONFIG.LLM.TIMEOUT_MS) });
        } catch (aiError) {
            console.error('Match analysis AI error:', safeErrorMessage(aiError));
            const mapped = mapAiError(aiError, ai.source);
            return NextResponse.json({ error: mapped.error }, { status: mapped.status });
        }

        const content = completion.choices[0]?.message?.content;
        if (!content) throw new Error('No content from AI');

        const parsed = JSON.parse(content);
        const validated = MatchAnalysisSchema.parse(parsed);

        return NextResponse.json(validated);

    } catch (error) {
        return errorResponse(error, 'Match analysis failed', 'Match analysis failed. Please try again.');
    } finally {
        if (analyzeLockKey && kvEnabled) {
            try {
                await kv.del(analyzeLockKey);
            } catch (error) {
                console.error('Failed to release analyze lock:', analyzeLockKey, error);
            }
        }
    }
}
