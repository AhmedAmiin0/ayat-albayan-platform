import { createHash } from 'node:crypto';
import { z } from 'zod';

// A small, valid PDF made in code for the lesson books journey (docs/74 «Tests»): one line of
// Helvetica per page, so no book page, font or binary file is ever committed.

/** Printable ASCII without the characters a PDF string escapes. */
const PLAIN = /^[\x20-\x27\x2a-\x5b\x5d-\x7e]+$/;

const bookPdfInput = z.object({
  pages: z.int().min(1).max(400),
  label: z.string().regex(PLAIN),
});
type BookPdfInput = z.input<typeof bookPdfInput>;

const PAGE_W = 420;
const PAGE_H = 595;

const pageContent = (text: string): string => `BT /F1 24 Tf 60 500 Td (${text}) Tj ET`;

/** Objects 1–3 are the catalog, the page tree and the font; each page then adds two. */
function objectsOf({ pages, label }: z.output<typeof bookPdfInput>): string[] {
  const pageIds = Array.from({ length: pages }, (_, i) => 4 + 2 * i);
  const kids = pageIds.map((n) => `${n} 0 R`).join(' ');
  const head = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${kids}] /Count ${pages} >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  const perPage = pageIds.flatMap((n, i) => {
    const stream = pageContent(`${label} page ${i + 1}`);
    return [
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] ` +
        `/Resources << /Font << /F1 3 0 R >> >> /Contents ${n + 1} 0 R >>`,
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    ];
  });
  return [...head, ...perPage];
}

/** `pages` pages, each reading «<label> page <n>»; the same input always gives the same bytes. */
export function bookPdf(input: BookPdfInput): Buffer {
  const objects = objectsOf(bookPdfInput.parse(input));
  let body = '%PDF-1.4\n';
  const offsets = objects.map((obj, i) => {
    const at = body.length;
    body += `${i + 1} 0 obj\n${obj}\nendobj\n`;
    return at;
  });
  const start = body.length;
  const rows = offsets.map((at) => `${String(at).padStart(10, '0')} 00000 n \n`).join('');
  const size = objects.length + 1;
  body += `xref\n0 ${size}\n0000000000 65535 f \n${rows}`;
  body += `trailer\n<< /Size ${size} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`;
  return Buffer.from(body, 'latin1');
}

/** The book version the upload sends: the file's sha256 in hex. */
export const bookVersion = (pdf: Uint8Array): string =>
  createHash('sha256').update(pdf).digest('hex');
