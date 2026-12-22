import OpenAI from 'openai';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Setup environment
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env.local') });

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    dangerouslyAllowBrowser: true
});

export interface EvalResult {
    score: number; // 0-100
    reason: string;
    pass: boolean;
}

export interface ComponentEval {
    factuality: EvalResult;
    tailoring: EvalResult;
    format: EvalResult;
    tone: EvalResult; // NEW
    overallScore: number;
}

export interface EvalReport {
    resume: ComponentEval;
    coverLetter: ComponentEval;
    overallScore: number;
}

export async function evaluateResume(
    originalProfile: string,
    jobDescription: string,
    generatedResume: any
): Promise<EvalReport> {
    const generatedJsonString = JSON.stringify(generatedResume, null, 2);

    const systemPrompt = `You are a strict QA Judge for an AI Resume Writer. 
    You will be given:
    1. ORIGINAL PROFILE (The user's truth).
    2. JOB DESCRIPTION (The target).
    3. GENERATED OUTPUT (The AI output containing 'resume' and 'coverLetter').
    
    You must evaluate BOTH the Resume and the Cover Letter.
    
    === PART 1: RESUME EVALUATION ===
    CRITERIA 1: FACTUALITY
    - Did the AI invent companies, years, or titles?
    - SCORE: 0 (Lied) or 100 (Truthful).
    
    CRITERIA 2: TAILORING
    - Did it include keywords from the JOB DESCRIPTION?
    - SCORE: 0-100.
    
    CRITERIA 3: FORMAT (RESUME)
    - Is the JSON structure valid?
    - Are there any placeholders like "[Your Name]"?
    - SCORE: 0 (Broken) or 100 (Perfect).

    CRITERIA 4: TONE (RESUME)
    - Does it sound like a high-impact human executive or a "Corporate Robot"?
    - PENALIZE BUZZWORDS: "Utilized", "Leveraged", "Synergistic", "Spearheaded", "Passionate", "Results-oriented", "Visionary".
    - REWARD: Active voice, concrete verbs ("Built", "Managed", "Created"), specific numbers.
    - SCORE: 0 (Robot/Fluff) to 100 (Human/specific).
    - REASON: Quote the specific buzzwords found.

    === PART 2: COVER LETTER EVALUATION ===
    CRITERIA 1: FACTUALITY (CL)
    - Did the AI invent stories or background?
    - SCORE: 0 (Lied) or 100 (Truthful).

    CRITERIA 2: TAILORING (CL)
    - Does it explicitly mention the company name found in the Job Description?
    - Does it mention the specific Job Title?
    - SCORE: 0 (Generic) or 100 (Specific).

    CRITERIA 3: FORMAT (CL)
    - Are there placeholders like "[Company Name]", "[Date]", "[City]"? (Instant Fail).
    - Is it 3-4 paragraphs long?
    - SCORE: 0 (Placeholders found) or 100 (Clean).

    CRITERIA 4: TONE (CL)
    - Does it sound authentic?
    - Avoid "I am writing to express my deep passion..." (Cliche).
    - SCORE: 0 (Cliche) to 100 (Authentic).
    
    OUTPUT FORMAT:
    Return a JSON object:
    {
      "resume": {
        "factuality": { "score": number, "reason": "string" },
        "tailoring": { "score": number, "reason": "string" },
        "format": { "score": number, "reason": "string" },
        "tone": { "score": number, "reason": "string" }
      },
      "coverLetter": {
        "factuality": { "score": number, "reason": "string" },
        "tailoring": { "score": number, "reason": "string" },
        "format": { "score": number, "reason": "string" },
        "tone": { "score": number, "reason": "string" }
      }
    }`;

    try {
        const completion = await openai.chat.completions.create({
            model: 'gpt-6-luna',
            messages: [
                { role: 'system', content: systemPrompt },
                {
                    role: 'user',
                    content: `ORIGINAL PROFILE:\n${originalProfile}\n\nJOB DESCRIPTION:\n${jobDescription}\n\nGENERATED OUTPUT JSON:\n${generatedJsonString}`
                }
            ],
            response_format: { type: 'json_object' }
        });

        const content = completion.choices[0]?.message?.content || '{}';
        const result = JSON.parse(content);

        // Calculate Scores (Weight Tone equally)
        const resumeScore = Math.round((result.resume.factuality.score + result.resume.tailoring.score + result.resume.format.score + result.resume.tone.score) / 4);
        const clScore = Math.round((result.coverLetter.factuality.score + result.coverLetter.tailoring.score + result.coverLetter.format.score + result.coverLetter.tone.score) / 4);
        const overallScore = Math.round((resumeScore + clScore) / 2);

        return {
            resume: { ...result.resume, overallScore: resumeScore },
            coverLetter: { ...result.coverLetter, overallScore: clScore },
            overallScore
        };

    } catch (error) {
        console.error('Judge Error:', error);
        const failParams = { score: 0, reason: 'Judge Failed', pass: false };
        const failComponent = { factuality: failParams, tailoring: failParams, format: failParams, tone: failParams, overallScore: 0 };
        return {
            resume: failComponent,
            coverLetter: failComponent,
            overallScore: 0
        };
    }
}
