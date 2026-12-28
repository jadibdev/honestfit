import { z } from 'zod';
import { GenerateResponseSchema } from '@/lib/schemas';

export type GenerateResponse = z.infer<typeof GenerateResponseSchema>;

function normalizeText(value: string): string {
    return value
        .toLowerCase()
        .replace(/[–—]/g, '-')
        .replace(/\s+/g, ' ')
        .trim();
}

function normalizeUrl(url: string): string {
    return url
        .toLowerCase()
        .replace(/^https?:\/\//, '')
        .replace(/^www\./, '')
        .replace(/[.,;:!?)\]]+$/, '')
        .replace(/\/$/, '');
}

/** Extracts domain/path URLs from resume text while ignoring email addresses. */
export function extractUrls(text: string): string[] {
    const matches = new Set<string>();
    const urlRegex = /(?:https?:\/\/)?(?:[a-z0-9-]+\.)+(?:app|io|com|org|net|dev|ai|co|gg|me)(?:\/[^\s),;\]"']*)?/gi;
    let m: RegExpExecArray | null;
    while ((m = urlRegex.exec(text)) !== null) {
        const idx = m.index;
        if (idx > 0 && text[idx - 1] === '@') continue;
        const before = text.slice(Math.max(0, idx - 40), idx);
        if (/[a-z0-9._%+-]+@[a-z0-9.-]*$/i.test(before)) continue;
        const cleaned = normalizeUrl(m[0]);
        if (cleaned.length > 4) matches.add(cleaned);
    }
    return Array.from(matches);
}

/** Extracts currencies, percentages, and comma-formatted counts from bullets. */
export function extractClaimsMetrics(text: string): string[] {
    const metrics = new Set<string>();
    const pattern = /(?:\$\d[\d,]*(?:\.\d+)?[kKmMbB]?|\d+(?:\.\d+)?%|\b\d{1,3}(?:,\d{3})+\b)/g;
    let m: RegExpExecArray | null;
    while ((m = pattern.exec(text)) !== null) {
        metrics.add(m[0]);
    }
    return Array.from(metrics);
}

function metricKey(raw: string): string {
    return raw.toLowerCase().replace(/[$,%\s]/g, '');
}

function collectBulletText(parsed: GenerateResponse): string {
    const parts: string[] = [];
    for (const exp of parsed.content.experience) {
        parts.push(...(exp.bullets || []));
    }
    for (const proj of parsed.content.projects || []) {
        parts.push(...(proj.bullets || []));
    }
    for (const sec of parsed.content.additionalSections || []) {
        for (const item of sec.items) {
            parts.push(...(item.bullets || []));
        }
    }
    return parts.join('\n');
}

function textContainsPhrase(normalizedSource: string, phrase: string): boolean {
    const needle = normalizeText(phrase);
    if (!needle) return true;
    if (normalizedSource.includes(needle)) return true;
    // Allow minor punctuation/hyphen variations (e.g., "Node.js" vs "Node")
    const stripped = needle.replace(/\.js$/i, '').replace(/[^\w\s+#/-]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!stripped) return true;
    if (stripped.length <= 3) {
        const escaped = stripped.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i').test(normalizedSource);
    }
    return normalizedSource.includes(stripped);
}

/**
 * Deterministic post-processor that replaces self-graded LLM scores and
 * catches hallucinated titles, unverified metrics, dropped URLs, and
 * ungrounded mapped skills in pure code.
 */
export function auditAndScoreGeneration(
    parsed: GenerateResponse,
    resumeText: string
): GenerateResponse {
    const normalizedSource = normalizeText(resumeText);
    const warnings = new Set<string>(parsed.analysis.honesty_warnings || []);

    // 1. Role / title fidelity check
    for (const exp of parsed.content.experience) {
        const role = exp.role.trim();
        const company = exp.company.trim();
        if (!role) continue;
        // Skip when the product/project name itself is placed in `role`
        if (company && normalizeText(role) === normalizeText(company)) continue;
        if (!textContainsPhrase(normalizedSource, role)) {
            warnings.add(`Unverified role title "${role}" (not found in original resume).`);
        }
    }

    // 2. Metric / number fidelity check across generated bullets
    const sourceMetricKeys = new Set(extractClaimsMetrics(resumeText).map(metricKey));
    const sourceDigitsCompact = resumeText.replace(/,/g, '').toLowerCase();
    for (const metric of extractClaimsMetrics(collectBulletText(parsed))) {
        const key = metricKey(metric);
        const rawDigits = metric.replace(/[^\d.]/g, '');
        if (!sourceMetricKeys.has(key) && !sourceDigitsCompact.includes(rawDigits)) {
            warnings.add(`Unverified metric "${metric}" in generated bullets (not found in original resume).`);
        }
    }

    // 3. Dropped live URL check
    const generatedSerialized = JSON.stringify(parsed.content).toLowerCase();
    for (const url of extractUrls(resumeText)) {
        if (!generatedSerialized.includes(url)) {
            warnings.add(`Source link "${url}" was omitted from the generated resume.`);
        }
    }

    // 4. Ground mapped skills against original resume text
    const originalMapped = parsed.analysis.mapped_skills || [];
    const missing = [...(parsed.analysis.gap_analysis?.missing_from_resume || [])];
    const inferredSet = new Set<string>(parsed.analysis.gap_analysis?.inferred_from_context || []);
    const groundedMapped = [];

    for (const entry of originalMapped) {
        if (textContainsPhrase(normalizedSource, entry.skill)) {
            groundedMapped.push(entry);
        } else {
            if (!inferredSet.has(entry.skill)) {
                inferredSet.add(entry.skill);
            }
            warnings.add(`Skill "${entry.skill}" was listed as matched but not found in original resume; moved to inferred.`);
        }
    }

    const inferred = Array.from(inferredSet);

    // 5. Deterministic ATS score from grounded skill counts
    const hasSkillBreakdown =
        parsed.analysis.mapped_skills !== undefined || parsed.analysis.gap_analysis !== undefined;
    const totalSkills = groundedMapped.length + inferred.length + missing.length;
    const deterministicScore =
        hasSkillBreakdown && totalSkills > 0
            ? Math.max(0, Math.min(100, Math.round(((groundedMapped.length + inferred.length * 0.5) / totalSkills) * 100)))
            : parsed.analysis.atsScore;

    return {
        ...parsed,
        analysis: {
            ...parsed.analysis,
            atsScore: deterministicScore,
            mapped_skills: parsed.analysis.mapped_skills !== undefined ? groundedMapped : undefined,
            gap_analysis: parsed.analysis.gap_analysis
                ? {
                    missing_from_resume: missing,
                    inferred_from_context: inferred,
                }
                : undefined,
            honesty_warnings: Array.from(warnings),
        },
    };
}
