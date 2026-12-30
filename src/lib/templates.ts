
export const RESUME_TEMPLATES = [
    {
        id: 'standard',
        name: 'Standard',
        description: 'Clean, professional, and ATS-optimized.',
        color: '#f3f4f6', // gray-100
        isPro: false,
    },
    {
        id: 'executive',
        name: 'Executive',
        description: 'Sophisticated serif typography with a sidebar layout.',
        color: '#d1fae5', // emerald-100
        isPro: true,
    },
    {
        id: 'modern',
        name: 'Modern',
        description: 'Bold headers and blue accents for a tech-forward look.',
        color: '#dbeafe', // blue-100
        isPro: true,
    },
    {
        id: 'compact',
        name: 'Compact',
        description: 'High-density layout to fit more content on one page.',
        color: '#f1f5f9', // slate-100
        isPro: true,
    },
    {
        id: 'creative',
        name: 'Creative',
        description: 'Distinctive styling for design and creative roles.',
        color: '#e5e7eb', // gray-200
        isPro: true,
    },
] as const;

export const COVER_LETTER_TEMPLATES = [
    {
        id: 'standard',
        name: 'Standard',
        description: 'Simple and effective.',
        color: '#f3f4f6',
        isPro: false,
    },
    {
        id: 'executive',
        name: 'Executive',
        description: 'Matches the Executive resume.',
        color: '#d1fae5',
        isPro: true,
    },
    {
        id: 'modern',
        name: 'Modern',
        description: 'Matches the Modern resume.',
        color: '#dbeafe',
        isPro: true,
    },
    {
        id: 'compact',
        name: 'Compact',
        description: 'Clean, high-density layout.',
        color: '#f1f5f9',
        isPro: true,
    },
    {
        id: 'creative',
        name: 'Creative',
        description: 'Matches the Creative resume.',
        color: '#e5e7eb',
        isPro: true,
    }
] as const;

export type ResumeTemplateId = typeof RESUME_TEMPLATES[number]['id'];
export type CoverLetterTemplateId = typeof COVER_LETTER_TEMPLATES[number]['id'];

/** Falls back when a generated section title is missing or concatenates multiple headers. */
export function safeSectionTitle(raw: string | undefined, fallback: string): string {
    const trimmed = raw?.trim();
    if (!trimmed || trimmed.includes(';') || trimmed.length > 35) {
        return fallback;
    }
    return trimmed;
}

/** Joins start and end dates without leaving a dangling separator when either side is empty. */
export function formatDateRange(
    startDate?: string,
    endDate?: string,
    separator = ' – '
): string {
    const start = startDate?.trim();
    const end = endDate?.trim();
    if (start && end) return start === end ? start : `${start}${separator}${end}`;
    return start || end || '';
}
