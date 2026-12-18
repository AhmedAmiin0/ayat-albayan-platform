import { describe, expect, it } from 'vitest';
import { lessonPageMarkSchema, pageMarkInputSchema, pageMarkKind } from '../page-marks.schemas';

const ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const base = { id: ID, book_id: ID, book_version: 'a'.repeat(64), page: 3, x: 0.1, y: 0.2 };
const band = { ...base, kind: 'highlight', w: 0.5, h: 0.04, color: 'green' };

describe('page mark input: rings and highlighter bands (docs/78 Part 1)', () => {
  it('knows the ring kinds and the highlight', () => {
    expect(pageMarkKind.options).toEqual(['mistake', 'tajweed', 'note', 'highlight']);
  });

  it('takes a band with its size and colour, never a note', () => {
    expect(pageMarkInputSchema.parse(band)).toEqual(band);
    expect(pageMarkInputSchema.safeParse({ ...band, note: 'x' }).success).toBe(false);
  });

  it('refuses a band with no size or colour, or off the page', () => {
    const { w, ...noW } = band;
    const { color, ...noColor } = band;
    expect([w, color]).toEqual([0.5, 'green']);
    [noW, noColor, { ...band, x: 0.7 }, { ...band, h: 0.01 }].forEach((b) => {
      expect(pageMarkInputSchema.safeParse(b).success).toBe(false);
    });
  });

  it('refuses a ring that carries a band size or colour', () => {
    const ring = { ...base, kind: 'mistake' };
    expect(pageMarkInputSchema.safeParse(ring).success).toBe(true);
    expect(pageMarkInputSchema.safeParse({ ...ring, w: 0.2 }).success).toBe(false);
    expect(pageMarkInputSchema.safeParse({ ...ring, color: 'pink' }).success).toBe(false);
  });

  it('the report form reads a highlight mark like a ring', () => {
    const mark = { student_id: ID, book_id: ID, book_title: 'نور البيان', page: 14, note: null };
    expect(lessonPageMarkSchema.safeParse({ ...mark, kind: 'highlight' }).success).toBe(true);
  });
});
