// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { PDFDocument, PDFName, PDFString, StandardFonts } from 'pdf-lib';
import { parsePdf, PDF_PARSE_ERROR_MESSAGE } from '@/lib/pdf';
import { PublicError } from '@/lib/http-errors';

const LINES = ['Jane Example', 'Senior Software Engineer', 'TypeScript and Postgres'];

/** Builds a small one-page resume-like PDF in memory (no fixtures, no personal data). */
async function makePdf(useObjectStreams: boolean): Promise<Buffer> {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const page = doc.addPage([612, 792]);
    LINES.forEach((line, i) => page.drawText(line, { x: 72, y: 700 - i * 24, size: 14, font }));
    return Buffer.from(await doc.save({ useObjectStreams }));
}

function expectAllLines(text: string) {
    for (const line of LINES) expect(text).toContain(line);
}

async function expectPublic400(promise: Promise<unknown>) {
    const error = await promise.then(
        () => {
            throw new Error('expected parsePdf to reject');
        },
        (e: unknown) => e
    );
    expect(error).toBeInstanceOf(PublicError);
    expect((error as PublicError).status).toBe(400);
    expect((error as PublicError).message).toBe(PDF_PARSE_ERROR_MESSAGE);
}

describe('parsePdf', () => {
    it('parses a PDF 1.5+ file with a cross-reference stream and object streams', async () => {
        const buffer = await makePdf(true);
        const raw = buffer.toString('latin1');
        // Guard that the fixture really uses the modern structure that broke pdf-parse.
        expect(raw).toContain('/Type /XRef');
        expect(raw).toContain('/Type /ObjStm');
        expect(raw).not.toMatch(/\nxref\s/);

        expectAllLines(await parsePdf(buffer));
    });

    it('parses a simple PDF with a classic xref table', async () => {
        const buffer = await makePdf(false);
        expect(buffer.toString('latin1')).toMatch(/\nxref\s/);

        expectAllLines(await parsePdf(buffer));
    });

    it('recovers from a wrong startxref offset (bad xref entry)', async () => {
        const raw = (await makePdf(false)).toString('latin1');
        const broken = raw.replace(/startxref\s+\d+/, 'startxref\n12');

        expectAllLines(await parsePdf(Buffer.from(broken, 'latin1')));
    });

    it('turns a garbage buffer into a 400 PublicError', async () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
        await expectPublic400(parsePdf(Buffer.from('this is definitely not a pdf')));
        spy.mockRestore();
    });

    it('turns a truncated PDF into a 400 PublicError', async () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
        const buffer = await makePdf(true);
        await expectPublic400(parsePdf(buffer.subarray(0, 40)));
        spy.mockRestore();
    });

    it('appends embedded hyperlink annotation URLs not visible in page text', async () => {
        const doc = await PDFDocument.create();
        const font = await doc.embedFont(StandardFonts.Helvetica);
        const page = doc.addPage([612, 792]);
        page.drawText('Jane Example', { x: 72, y: 720, size: 14, font });
        page.drawText('GitHub · LinkedIn', { x: 72, y: 696, size: 12, font });
        const linkAnnot = doc.context.register(
            doc.context.obj({
                Type: 'Annot',
                Subtype: 'Link',
                Rect: [72, 692, 180, 710],
                Border: [0, 0, 0],
                A: {
                    Type: 'Action',
                    S: 'URI',
                    URI: PDFString.of('https://github.com/jane-example'),
                },
            })
        );
        page.node.set(PDFName.of('Annots'), doc.context.obj([linkAnnot]));
        const buffer = Buffer.from(await doc.save({ useObjectStreams: true }));

        const text = await parsePdf(buffer);
        expect(text).toContain('Jane Example');
        expect(text).toContain('https://github.com/jane-example');
    });
});
