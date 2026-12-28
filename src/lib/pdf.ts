import { extractText, getDocumentProxy } from 'unpdf';
import { safeErrorMessage } from '@/lib/ai/redact';
import { PublicError } from '@/lib/http-errors';

export const PDF_PARSE_ERROR_MESSAGE =
    'Could not read that PDF. Try another file or paste your resume as text.';

/**
 * Extracts link annotation URLs from every page so clickable labels like
 * "GitHub · LinkedIn · Portfolio" aren't lost during plain text extraction.
 */
async function extractPdfLinks(pdf: Awaited<ReturnType<typeof getDocumentProxy>>): Promise<string[]> {
    const links = new Set<string>();
    const numPages = pdf.numPages || 0;
    for (let i = 1; i <= numPages; i++) {
        try {
            const page = await pdf.getPage(i);
            const annotations = await page.getAnnotations();
            for (const annot of annotations as Array<{ subtype?: string; url?: string; unsafeUrl?: string }>) {
                if (annot?.subtype !== 'Link') continue;
                const raw = (annot.url || annot.unsafeUrl || '').trim();
                if (!raw) continue;
                if (/^(https?:\/\/|mailto:)/i.test(raw)) {
                    links.add(raw);
                }
            }
        } catch {
            // Skip unreadable annotations on individual pages without failing text extraction.
        }
    }
    return Array.from(links);
}

/**
 * Extracts the text (plus embedded hyperlink URLs) of a PDF upload.
 *
 * Uses unpdf's serverless pdf.js build, which handles PDF 1.5+ cross-reference
 * streams, object streams and slightly broken xref tables (common in Word and
 * Google Docs exports). Any failure becomes a 400 PublicError; only a redacted
 * message is logged.
 */
export async function parsePdf(buffer: Buffer | Uint8Array): Promise<string> {
    try {
        // Copy into a fresh Uint8Array: pdf.js may transfer/detach the buffer it gets.
        const pdf = await getDocumentProxy(new Uint8Array(buffer));
        try {
            const { text } = await extractText(pdf, { mergePages: true });
            const links = await extractPdfLinks(pdf);
            const lowerText = text.toLowerCase();
            const missingLinks = links.filter((url) => {
                const clean = url.replace(/^mailto:/i, '').replace(/^https?:\/\//i, '').replace(/\/$/, '').toLowerCase();
                return clean.length > 0 && !lowerText.includes(clean);
            });
            if (missingLinks.length === 0) return text;
            return `${text}\n\nLinks:\n${missingLinks.join('\n')}`;
        } finally {
            // Free pdf.js resources (fonts, parsed objects) held for this document.
            await pdf.loadingTask.destroy();
        }
    } catch (error) {
        console.error('Error parsing PDF:', safeErrorMessage(error));
        throw new PublicError(400, PDF_PARSE_ERROR_MESSAGE);
    }
}
