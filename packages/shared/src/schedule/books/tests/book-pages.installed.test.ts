import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { grownAnswer } from '@ab/testing/grown-answer';
import { lessonBookPagesSchema } from '../lesson-book-pages.schemas';
import { lessonPageMarksListSchema, savedPageMarksSchema } from '../page-marks.schemas';

// The book answers as staff and family app builds with the closed schemas read them.
const unit = z.number().min(0).max(1);
const kind = z.enum(['mistake', 'tajweed', 'note']);
const ring = z.strictObject({ id: z.uuid(), kind, x: unit, y: unit, note: z.string().nullable() });
const band = z.strictObject({
  id: z.uuid(),
  kind: z.literal('highlight'),
  x: unit,
  y: unit,
  w: unit,
  h: unit,
  color: z.enum(['yellow', 'green', 'pink']),
});
const page = z.strictObject({
  book_id: z.uuid(),
  title: z.string(),
  page: z.int().min(1),
  version: z.string(),
  url: z.url(),
  w: z.int().min(1),
  h: z.int().min(1),
  marks: z.array(z.discriminatedUnion('kind', [ring, band])),
});
const mark = z.strictObject({
  student_id: z.uuid(),
  book_id: z.uuid(),
  book_title: z.string(),
  page: z.int().min(1),
  kind: z.enum([...kind.options, 'highlight']),
  note: z.string().nullable(),
  verse: z.int().optional(),
  half: z.union([z.literal(0), z.literal(1)]).optional(),
  word_text: z.string().optional(),
  letter_text: z.string().nullable().optional(),
});
const INSTALLED = {
  pages: z.strictObject({ pages: z.array(page), expires_at: z.iso.datetime({ offset: true }) }),
  marks: z.strictObject({ marks: z.array(mark) }),
  saved: z.strictObject({ saved: z.int().min(0), replayed: z.boolean() }),
};

const ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const pages = {
  pages: [
    {
      book_id: ID,
      title: 'نور البيان',
      page: 14,
      version: 'a'.repeat(64),
      url: 'https://files.example/p14.jpg',
      w: 1280,
      h: 1800,
      marks: [
        { id: ID, kind: 'mistake', x: 0.5, y: 0.5, note: null },
        { id: ID, kind: 'highlight', x: 0.1, y: 0.2, w: 0.5, h: 0.04, color: 'yellow' },
      ],
    },
  ],
  expires_at: '2026-12-18T10:10:00.000Z',
};
const onBook = { student_id: ID, book_id: ID, book_title: 'تحفة الأطفال', page: 2 };
const marks = {
  marks: [
    { ...onBook, kind: 'highlight', note: null },
    {
      ...onBook,
      kind: 'mistake',
      note: 'أعد',
      verse: 12,
      half: 1,
      word_text: 'مَدّ',
      letter_text: null,
    },
  ],
};

describe.each([
  {
    of: 'the marked pages',
    schema: lessonBookPagesSchema,
    installed: INSTALLED.pages,
    answer: pages,
  },
  {
    of: 'the marks of the report form',
    schema: lessonPageMarksListSchema,
    installed: INSTALLED.marks,
    answer: marks,
  },
  {
    of: 'a save',
    schema: savedPageMarksSchema,
    installed: INSTALLED.saved,
    answer: { saved: 2, replayed: false },
  },
])('$of between an api and an app of different age', ({ schema, installed, answer }) => {
  it('an installed app reads what the api sends today', () => {
    expect(installed.parse(schema.parse(answer))).toEqual(answer);
  });

  it('reads an answer that has grown', () => {
    expect(schema.parse(grownAnswer(answer))).toEqual(answer);
  });
});

describe('a mark of a later kind', () => {
  const later = { id: ID, kind: 'underline', x: 0.1, y: 0.2 };

  it('is left out of its page, and the marks known here stay', () => {
    const [first] = pages.pages;
    const grown = { ...pages, pages: [{ ...first, marks: [later, ...(first?.marks ?? [])] }] };
    expect(lessonBookPagesSchema.parse(grown)).toEqual(pages);
  });

  it('is refused in the marks the report form sends back', () => {
    const grown = { marks: [{ ...onBook, kind: 'underline', note: null }] };
    expect(lessonPageMarksListSchema.safeParse(grown).success).toBe(false);
  });
});
