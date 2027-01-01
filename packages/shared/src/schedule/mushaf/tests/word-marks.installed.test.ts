import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { grownAnswer } from '@ab/testing/grown-answer';
import { mushafPage } from '..';
import { lessonWordMarksList, savedWordMarks, saveWordMarksBody } from '../word-marks.schemas';

// The marks and the page files as staff and family app builds with the closed schemas read them.
const surah = z.int().min(1).max(114);
const blocks = z.discriminatedUnion('t', [
  z.strictObject({ t: z.literal('surah'), s: surah }),
  z.strictObject({ t: z.literal('basmala'), text: z.string().min(1) }),
  z.strictObject({
    t: z.literal('ayah'),
    s: surah,
    a: z.int().min(1).max(286),
    w: z.array(z.string().min(1)).min(1),
  }),
]);
const mark = z.strictObject({
  word: z.string(),
  kind: z.enum(['mistake', 'tajweed', 'note']),
  student_id: z.uuid(),
});
const INSTALLED = {
  page: z.strictObject({
    v: z.literal(1),
    p: z.int().min(1).max(604),
    b: z.array(blocks).min(1),
    c: z.string().min(1).optional(),
  }),
  marks: z.strictObject({ marks: z.array(mark) }),
  saved: z.strictObject({ saved: z.int().min(0), replayed: z.boolean() }),
};

const student_id = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const page = {
  v: 1,
  p: 2,
  b: [
    { t: 'surah', s: 2 },
    { t: 'basmala', text: 'بِسْمِ اللَّهِ' },
    { t: 'ayah', s: 2, a: 1, w: ['الٓمٓ'] },
  ],
  c: 'tanzil.net',
};

describe.each([
  { of: 'a page file', schema: mushafPage, installed: INSTALLED.page, answer: page },
  {
    of: 'the marks of a lesson',
    schema: lessonWordMarksList,
    installed: INSTALLED.marks,
    answer: { marks: [{ word: '1:1:1', kind: 'note', student_id }] },
  },
  {
    of: 'a save',
    schema: savedWordMarks,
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

describe('a room mark of a later kind', () => {
  const later = { word: '1:1:1', kind: 'breath', student_id };

  it('is refused, never renamed: the report form would save it as another kind', () => {
    expect(lessonWordMarksList.safeParse({ marks: [later] }).success).toBe(false);
  });

  it('is never saved', () => {
    const { student_id: _student, ...mark } = later;
    const body = { idempotency_key: student_id, student_id, marks: [mark] };
    expect(saveWordMarksBody.safeParse(body).success).toBe(false);
  });
});
