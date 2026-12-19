import { PROGRAMS } from '@ab/catalog';
import { describe, expect, it } from 'vitest';
import { reportContentSchema } from './content';
import { keptContent } from './rules';

const lined = reportContentSchema.parse({
  arabic: { topic: 'x' },
  pageLines: [
    {
      book_id: 'b0000000-0000-4000-8000-000000000001',
      book: 'نور البيان',
      page: 3,
      mistake: 1,
      tajweed: 0,
      notes: ['مد'],
    },
  ],
});

describe('the book page lines a send stores (docs/74 «Report»)', () => {
  it('every attended program keeps them: a book serves any lesson', () => {
    const kept = PROGRAMS.map((p) => keptContent('late', p, lined).pageLines);
    expect(kept).toEqual(PROGRAMS.map(() => lined.pageLines));
  });

  it('an absent or excused lesson stores none', () => {
    expect(keptContent('absent', 'arabic', lined).pageLines).toBeUndefined();
    expect(keptContent('excused', 'quran', lined).pageLines).toBeUndefined();
  });

  it('a report with no lines stays without them', () => {
    expect(
      keptContent('on_time', 'quran', reportContentSchema.parse({})).pageLines,
    ).toBeUndefined();
  });

  it('refuses a line past the report limits', () => {
    const bad = { ...lined.pageLines?.[0], page: 0 };
    expect(reportContentSchema.safeParse({ pageLines: [bad] }).success).toBe(false);
  });

  it('counts highlighter bands, and an older line without the count reads as none', () => {
    expect(lined.pageLines?.[0]?.highlight).toBe(0);
    const banded = { ...lined.pageLines?.[0], highlight: 2 };
    expect(reportContentSchema.parse({ pageLines: [banded] }).pageLines?.[0]?.highlight).toBe(2);
  });
});
