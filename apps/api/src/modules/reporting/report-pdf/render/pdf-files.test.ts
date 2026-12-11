import { describe, expect, it } from 'vitest';
import { pdfFiles } from './pdf-files';

const PUBLIC_ID = '4f1d2c3b-5a6e-4f70-8a91-b2c3d4e5f607';
const ORIGIN = 'https://app.test';
const file = (id: string, mime: string, over: { size?: number; created_at?: string } = {}) => ({
  id,
  mime,
  size: over.size ?? 2_097_152,
  created_at: over.created_at ?? '2026-09-29T15:00:00Z',
});
const A = '0b1c2d3e-4f50-4a61-8b72-c3d4e5f60718';
const B = '1c2d3e4f-5061-4b72-8c83-d4e5f6071829';
const C = '2d3e4f50-6172-4c83-9d94-e5f60718293a';

describe('pdfFiles', () => {
  it('lists the files oldest first, numbered as the report page numbers them', () => {
    const attachments = [
      file(B, 'audio/mpeg', { created_at: '2026-09-29T15:05:00Z' }),
      file(A, 'image/jpeg', { created_at: '2026-09-29T15:01:00Z' }),
    ];
    const files = pdfFiles({ attachments, origin: ORIGIN, publicId: PUBLIC_ID });
    expect(files.map((f) => [f.n, f.kind])).toEqual([
      [1, 'image'],
      [2, 'audio'],
    ]);
  });

  it('links each file to the report page, which asks for the WhatsApp code first', () => {
    const [only] = pdfFiles({
      attachments: [file(A, 'application/pdf')],
      origin: ORIGIN,
      publicId: PUBLIC_ID,
    });
    expect(only?.url).toBe(`${ORIGIN}/report/${PUBLIC_ID}?file=${A}`);
    expect(only?.kind).toBe('pdf');
  });

  it('prints the size in megabytes with one decimal, never below 0.1', () => {
    const attachments = [
      file(A, 'image/png', { size: 2_621_440 }),
      file(C, 'image/png', { size: 10, created_at: '2026-09-29T16:00:00Z' }),
    ];
    const files = pdfFiles({ attachments, origin: ORIGIN, publicId: PUBLIC_ID });
    expect(files.map((f) => f.mb)).toEqual(['2.5', '0.1']);
  });

  it('treats an unknown type as an image, the commonest upload', () => {
    const [only] = pdfFiles({
      attachments: [file(A, 'video/mp4')],
      origin: ORIGIN,
      publicId: PUBLIC_ID,
    });
    expect(only?.kind).toBe('image');
  });

  it('lists nothing without a web origin: a link must be absolute to open from a PDF', () => {
    expect(
      pdfFiles({ attachments: [file(A, 'image/png')], origin: '', publicId: PUBLIC_ID }),
    ).toEqual([]);
  });

  it('lists nothing for a report without files', () => {
    expect(pdfFiles({ attachments: [], origin: ORIGIN, publicId: PUBLIC_ID })).toEqual([]);
  });

  it('lists nothing for a report read without its attachments', () => {
    expect(pdfFiles({ origin: ORIGIN, publicId: PUBLIC_ID })).toEqual([]);
  });
});
