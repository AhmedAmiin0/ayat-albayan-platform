import { describe, expect, it } from 'vitest';
import { reportContentSchema, type ReportContentInput } from './content';
import { legacyTexts } from './legacy';
import { juzProgress } from './progress';
import { contentGrades, keptContent, legacyGrades, memoryOf, suggestOverall } from './rules';

// Whole-juz parts count wherever the surah parts do: grades, what a send keeps, the v1 columns,
// the picker's memory and the family's juz progress.

const content = (c: ReportContentInput) => reportContentSchema.parse(c);
const amma = content({
  segments: [{ kind: 'new', surah: 67, from: 1, to: 15, grade: 'excellent' }],
  juzParts: [
    { kind: 'revision', juz: 30, grade: 'good' },
    { kind: 'revision', juz: 29, grade: null },
  ],
});
const juzLabel = (juz: number) => `juz:${juz}`;

describe('juz parts in the report rules', () => {
  it('their grades follow the surah parts’ and feed the suggested overall', () => {
    expect(contentGrades('quran', amma)).toEqual(['excellent', 'good', null]);
    const onlyJuz = content({ juzParts: [{ kind: 'revision', juz: 30, grade: 'good' }] });
    expect(suggestOverall('quran', onlyJuz)).toBe('good');
  });

  it('a Quran send keeps them; another program or an absence drops them', () => {
    expect(keptContent('on_time', 'quran', amma).juzParts).toEqual(amma.juzParts);
    expect(keptContent('on_time', 'arabic', amma).juzParts).toEqual([]);
    expect(keptContent('absent', 'quran', amma).juzParts).toEqual([]);
  });

  it('a track’s v1 grade is its first surah part’s, else its first juz part’s', () => {
    expect(legacyGrades(amma)).toEqual({
      grade_recitation: null,
      grade_memorization: 'excellent',
      grade_revision: 'good',
    });
  });

  it('the v1 text of a track lists its surah parts, then its juz', () => {
    const both = content({
      segments: [{ kind: 'revision', surah: 1, from: 1, to: 7 }],
      juzParts: amma.juzParts,
    });
    expect(legacyTexts(both, String, juzLabel).revision).toBe('الفاتحة 1–7، juz:30، juz:29');
    expect(legacyTexts(amma, String, juzLabel).revision).toBe('juz:30، juz:29');
  });
});

describe('juz parts in the memory and progress', () => {
  it('a track with only juz remembers the last juz’s last surah range', () => {
    const onlyJuz = content({ juzParts: [{ kind: 'revision', juz: 1 }] });
    expect(memoryOf([onlyJuz]).last.revision).toEqual({ surah: 2, from: 1, to: 141 });
  });

  it('a track’s surah part wins over its juz parts', () => {
    const mixed = content({
      segments: [{ kind: 'revision', surah: 78, from: 1, to: 40 }],
      juzParts: [{ kind: 'revision', juz: 1 }],
    });
    expect(memoryOf([mixed]).last.revision).toEqual({ surah: 78, from: 1, to: 40 });
  });

  it('a juz revised today counts as held, whole', () => {
    const today = content({ juzParts: [{ kind: 'revision', juz: 30 }] });
    const p = juzProgress(today, []);
    expect(p?.juz).toBe(30);
    expect(p && p.done === p.total).toBe(true);
    expect(p?.completed).toEqual([30]);
  });

  it('the progress anchor is the new memorization’s juz before any other part', () => {
    const today = content({
      juzParts: [
        { kind: 'revision', juz: 30 },
        { kind: 'new', juz: 29 },
      ],
    });
    expect(juzProgress(today, [])?.juz).toBe(29);
    expect(juzProgress(content({}), [])).toBeNull();
  });
});
