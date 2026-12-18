import { describe, expect, it } from 'vitest';
import { lessonBookPagesSchema, storedPageMarkSchema } from '../lesson-book-pages.schemas';

const ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const ring = { id: ID, kind: 'mistake', x: 0.5, y: 0.5, note: null };
const band = { id: ID, kind: 'highlight', x: 0.1, y: 0.2, w: 0.5, h: 0.04, color: 'yellow' };

describe('a lesson’s marked book pages, read after the lesson (docs/78 Part 1)', () => {
  it('reads a ring and a band, each by its kind', () => {
    expect(storedPageMarkSchema.parse(ring)).toEqual(ring);
    expect(storedPageMarkSchema.parse(band)).toEqual(band);
    expect(storedPageMarkSchema.safeParse({ ...band, color: null }).success).toBe(false);
  });

  it('lists each marked page with its signed link and size', () => {
    const page = {
      book_id: ID,
      title: 'نور البيان',
      page: 14,
      version: 'a'.repeat(64),
      url: 'https://files.example/p14.jpg',
      w: 1280,
      h: 1800,
      marks: [ring, band],
    };
    const list = { pages: [page], expires_at: '2026-12-18T10:10:00.000Z' };
    expect(lessonBookPagesSchema.parse(list)).toEqual(list);
  });
});
