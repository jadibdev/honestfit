import { extractText, getDocumentProxy } from 'unpdf';
import { safeErrorMessage } from '@/lib/ai/redact';
import { PublicError } from '@/lib/http-errors';

export const PDF_PARSE_ERROR_MESSAGE =
    'Could not read that PDF. Try another file or paste your resume as text.';

/**
 * Extracts the text of a PDF upload.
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
            return text;
        } finally {
            // Free pdf.js resources (fonts, parsed objects) held for this document.
            await pdf.loadingTask.destroy();
        }
    } catch (error) {
        console.error('Error parsing PDF:', safeErrorMessage(error));
        throw new PublicError(400, PDF_PARSE_ERROR_MESSAGE);
    }
}
