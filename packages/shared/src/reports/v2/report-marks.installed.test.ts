import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { grownAnswer } from '@ab/testing/grown-answer';
import { reportContentSchema, reportV2DraftSchema } from '..';

// The marks a report keeps as staff and family app builds with the closed schemas read them.
const kind = z.enum(['mistake', 'tajweed', 'note']);
const count = z.int().min(0).max(500);
const INSTALLED = z.object({
  wordMarks: z.array(z.strictObject({ word: z.string(), kind, text: z.string().optional() })),
  pageLines: z.array(
    z.strictObject({
      book_id: z.uuid(),
      book: z.string(),
      page: z.int().min(1).max(2000),
      mistake: count,
      tajweed: count,
      highlight: count.default(0),
      notes: z.array(z.string()).max(10),
    }),
  ),
  verseMarks: z.array(
    z.strictObject({
      book_id: z.uuid(),
      book: z.string(),
      verse: z.int().min(1).max(999),
      half: z.union([z.literal(0), z.literal(1)]),
      word: z.string(),
      letter: z.string().nullable(),
      kind,
      note: z.string().nullable(),
    }),
  ),
});

const book = { book_id: 'b0000000-0000-4000-8000-000000000001', book: 'نور البيان' };
const marks = {
  wordMarks: [{ word: '2:255:3', kind: 'mistake', text: 'لَا' }],
  pageLines: [{ ...book, page: 3, mistake: 1, tajweed: 0, highlight: 2, notes: ['مد'] }],
  verseMarks: [
    { ...book, verse: 12, half: 1, word: 'مَدّ', letter: null, kind: 'note', note: 'أعد' },
  ],
};
const LISTS = ['wordMarks', 'pageLines', 'verseMarks'] as const;

describe('the marks a report keeps', () => {
  it('an installed app reads what the api sends today', () => {
    expect(INSTALLED.parse(reportContentSchema.parse(marks))).toEqual(marks);
  });

  it('a saved report with a mark field this build does not know still opens', () => {
    expect(reportContentSchema.parse(grownAnswer(marks))).toMatchObject(marks);
  });

  it.each(LISTS)('a sent mark with an extra key is refused: %s', (list) => {
    const sent = { content: { [list]: marks[list] } };
    expect(reportV2DraftSchema.safeParse(sent).success).toBe(true);
    const extra = { content: { [list]: grownAnswer(marks[list]) } };
    expect(reportV2DraftSchema.safeParse(extra).success).toBe(false);
  });
});
