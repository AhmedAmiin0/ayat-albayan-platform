import { describe, expect, it } from 'vitest';
import { emptyContent, MAX_SEGMENTS, MAX_SEGMENTS_READ, reportContentSchema } from './content';
import { REPORT_PAGE_LINES_MAX } from './page-lines.schemas';
import { reportV2DraftSchema, reportV2SubmitSchema } from './schema';

const seg = (
  kind: string,
  [surah, from, to]: [number, number, number],
  grade: string | null = 'excellent',
) => ({ kind, surah, from, to, grade });
const parts = (n: number) => ({ segments: Array(n).fill(seg('new', [1, 1, 7])) });
const quran = { segments: [seg('recited', [67, 1, 15]), seg('new', [67, 16, 22], 'very_good')] };
const base = {
  expectedVersion: 0,
  attendance: 'on_time',
  program: 'quran',
  overall: 'very_good',
} as const;

const problem = (body: unknown) => {
  const r = reportV2SubmitSchema.safeParse(body);
  return r.success ? null : r.error.issues[0]?.message;
};

describe('reportContentSchema', () => {
  it('fills every part with its default', () => {
    expect(emptyContent()).toEqual({
      segments: [],
      juzParts: [],
      tajweed: null,
      arabic: null,
      islamic: null,
      quick: [],
      notes: { recited: null, new: null, revision: null },
    });
    expect(reportContentSchema.parse({ arabic: { topic: '  ' } }).arabic).toEqual({
      topic: null,
      skills: { reading: null, writing: null, listening: null, grammar: null },
    });
  });

  it('rejects a range outside the surah or reversed (invalid_range)', () => {
    const bad = (s: object) =>
      reportContentSchema.safeParse({ segments: [s] }).error?.issues[0]?.message;
    expect(bad(seg('new', [67, 16, 31]))).toBe('invalid_range');
    expect(bad(seg('new', [67, 22, 16]))).toBe('invalid_range');
    expect(bad(seg('new', [115, 1, 1]))).toBeDefined();
    expect(bad(seg('new', [114, 1, 6]))).toBeUndefined();
  });

  it('reads up to MAX_SEGMENTS_READ parts and refuses unknown tracks and chips', () => {
    expect(reportContentSchema.safeParse(parts(MAX_SEGMENTS + 1)).success).toBe(true);
    expect(reportContentSchema.safeParse(parts(MAX_SEGMENTS_READ + 1)).success).toBe(false);
    expect(reportContentSchema.safeParse({ segments: [seg('tafsir', [1, 1, 7])] }).success).toBe(
      false,
    );
    expect(reportContentSchema.safeParse({ tajweed: 'idgham_x' }).success).toBe(false);
  });
});

describe('reportV2DraftSchema', () => {
  it('accepts a partial autosave and leaves the rest out', () => {
    const out = reportV2DraftSchema.parse({ homework: ' ' });
    expect(out).toEqual({ homework: null });
  });
});

describe('reportContentSchema — several surahs and track notes', () => {
  it('keeps several surahs of one track, each with its own range and grade', () => {
    const content = reportContentSchema.parse({
      segments: [seg('new', [1, 1, 7]), seg('new', [112, 1, 4], null), seg('new', [113, 1, 5])],
    });
    expect(content.segments.map((s) => [s.kind, s.surah, s.grade])).toEqual([
      ['new', 1, 'excellent'],
      ['new', 112, null],
      ['new', 113, 'excellent'],
    ]);
  });

  it('parses a note per track, trimmed, empty as null, at most 1000 characters', () => {
    const { notes } = reportContentSchema.parse({ notes: { recited: ' من الآية ١ ', new: '  ' } });
    expect(notes).toEqual({ recited: 'من الآية ١', new: null, revision: null });
    const long = (n: number) => ({ notes: { revision: 'ا'.repeat(n) } });
    expect(reportContentSchema.safeParse(long(1000)).success).toBe(true);
    expect(reportContentSchema.safeParse(long(1001)).success).toBe(false);
  });

  it('still parses a stored content that has no notes (old reports)', () => {
    const old = { segments: [seg('new', [67, 16, 22])], tajweed: null, quick: [] };
    expect(reportContentSchema.parse(old).notes).toEqual({
      recited: null,
      new: null,
      revision: null,
    });
  });
});

describe('reportV2SubmitSchema', () => {
  it('only attendance is required: a report with nothing else submits, per program', () => {
    const attendance = { expectedVersion: 0, attendance: 'on_time' } as const;
    for (const program of ['quran', 'arabic', 'islamic_studies'] as const)
      expect(problem({ ...attendance, program })).toBeNull();
    expect(problem({ ...attendance, program: 'quran', attendance: 'late', content: {} })).toBeNull();
  });

  it('accepts ungraded parts, a half-filled Arabic or Islamic form and no overall grade', () => {
    const ungraded = { segments: [seg('new', [67, 16, 22], null)] };
    expect(problem({ ...base, overall: null, content: ungraded })).toBeNull();
    expect(problem({ ...base, program: 'arabic', content: { arabic: { topic: 'س' } } })).toBeNull();
    const islamic = { islamic: { domain: 'fiqh' } };
    expect(problem({ ...base, program: 'islamic_studies', content: islamic })).toBeNull();
  });

  it('absent or excused: no content and no grade needed', () => {
    expect(problem({ ...base, attendance: 'absent', overall: null, content: {} })).toBeNull();
    expect(problem({ ...base, attendance: 'excused', overall: null })).toBeNull();
  });

  it('needs attendance and a program', () => {
    expect(problem({ ...base, attendance: null, content: quran })).toBe('missing_attendance');
    expect(
      reportV2SubmitSchema.safeParse({ ...base, program: undefined, content: quran }).success,
    ).toBe(false);
  });
});

describe('the send cap', () => {
  it('a send or an autosave holds at most MAX_SEGMENTS parts, the most older apps read', () => {
    expect(problem({ ...base, content: parts(MAX_SEGMENTS + 1) })).toBe('too_many_segments');
    expect(problem({ ...base, content: parts(MAX_SEGMENTS) })).toBeNull();
    expect(reportV2DraftSchema.safeParse({ content: parts(MAX_SEGMENTS + 1) }).success).toBe(false);
  });

  const book = { book_id: 'b0000000-0000-4000-8000-000000000001', book: 'نور البيان' };
  const mark = { verse: 12, half: 1, word: 'مَدّ', letter: null, kind: 'note', note: null };
  it.each([
    ['pageLines', { ...book, page: 3, mistake: 1, tajweed: 0, notes: [] }],
    ['verseMarks', { ...book, ...mark }],
  ])('a send or an autosave holds at most REPORT_PAGE_LINES_MAX %s', (list, line) => {
    const marks = (n: number) => ({ ...base, content: { [list]: Array(n).fill(line) } });
    for (const schema of [reportV2DraftSchema, reportV2SubmitSchema]) {
      expect(schema.safeParse(marks(REPORT_PAGE_LINES_MAX)).success).toBe(true);
      const { error } = schema.safeParse(marks(REPORT_PAGE_LINES_MAX + 1));
      expect(error?.issues).toMatchObject([{ code: 'too_big', path: ['content', list] }]);
    }
  });
});
