import { describe, expect, it } from 'vitest';
import { emptyContent, MAX_JUZ_PARTS, reportContentSchema } from './content';
import {
  addJuzParts,
  contentRanges,
  juzPartsLeft,
  juzPartsOf,
  segmentsLeft,
  withJuzPart,
} from './juz-parts';
import { reportV2DraftSchema } from './schema';

const revision = (juz: number[]) => addJuzParts(emptyContent(), { kind: 'revision', juz });

describe('whole-juz parts in the report content', () => {
  it('a content saved before juz parts existed reads with none', () => {
    expect(reportContentSchema.parse({}).juzParts).toEqual([]);
  });

  it('a juz is 1–30, on one of the three tracks', () => {
    const part = (juz: number) =>
      reportContentSchema.safeParse({ juzParts: [{ kind: 'new', juz }] }).success;
    expect([part(1), part(30)]).toEqual([true, true]);
    expect([part(0), part(31), part(2.5)]).toEqual([false, false, false]);
    expect(reportContentSchema.parse({ juzParts: [{ kind: 'new', juz: 30 }] }).juzParts).toEqual([
      { kind: 'new', juz: 30, grade: null },
    ]);
  });

  it('a draft holds at most MAX_JUZ_PARTS juz parts', () => {
    const parts = (n: number) =>
      Array.from({ length: n }, (_, i) => ({ kind: 'revision' as const, juz: (i % 30) + 1 }));
    const draft = (n: number) => reportV2DraftSchema.safeParse({ content: { juzParts: parts(n) } });
    expect(draft(MAX_JUZ_PARTS).success).toBe(true);
    const over = draft(MAX_JUZ_PARTS + 1);
    expect(over.success).toBe(false);
    expect(over.error?.issues[0]?.message).toBe('too_many_juz');
  });
});

describe('juz part edits', () => {
  it('adds several juz to a track in pick order, ungraded', () => {
    expect(revision([30, 29]).juzParts).toEqual([
      { kind: 'revision', juz: 30, grade: null },
      { kind: 'revision', juz: 29, grade: null },
    ]);
  });

  it('a juz already on the track is not added twice; another track may take it', () => {
    const twice = addJuzParts(revision([30]), { kind: 'revision', juz: [30, 1] });
    expect(twice.juzParts.map((p) => p.juz)).toEqual([30, 1]);
    const recited = addJuzParts(twice, { kind: 'recited', juz: [30] });
    expect(juzPartsOf(recited, 'recited').map(({ part, index }) => [part.juz, index])).toEqual([
      [30, 2],
    ]);
  });

  it('stops at MAX_JUZ_PARTS and says how many are left', () => {
    const all = Array.from({ length: 30 }, (_, i) => i + 1);
    const full = revision(all);
    expect(juzPartsLeft(full)).toBe(MAX_JUZ_PARTS - 30);
    const more = addJuzParts(full, { kind: 'new', juz: all });
    expect(more.juzParts).toHaveLength(MAX_JUZ_PARTS);
    expect(juzPartsLeft(more)).toBe(0);
    expect(juzPartsLeft(emptyContent())).toBe(MAX_JUZ_PARTS);
  });

  it('grades or removes one part by its index', () => {
    const two = revision([30, 29]);
    const graded = withJuzPart(two, { index: 1, part: { kind: 'revision', juz: 29, grade: 'good' } });
    expect(graded.juzParts[1]?.grade).toBe('good');
    expect(withJuzPart(graded, { index: 0, part: null }).juzParts.map((p) => p.juz)).toEqual([29]);
    expect(withJuzPart(two, { index: 5, part: null })).toEqual(two);
  });

  it('segmentsLeft: the surah parts a form can still add', () => {
    const one = { ...emptyContent(), segments: [{ kind: 'new' as const, surah: 1, from: 1, to: 7, grade: null }] };
    expect(segmentsLeft(emptyContent()) - segmentsLeft(one)).toBe(1);
  });

  it('contentRanges: the surah parts, then each juz as its surah ranges', () => {
    const c = {
      ...revision([2]),
      segments: [{ kind: 'new' as const, surah: 67, from: 1, to: 15, grade: null }],
    };
    expect(contentRanges(c)).toEqual([
      { surah: 67, from: 1, to: 15 },
      { surah: 2, from: 142, to: 252 },
    ]);
  });
});
