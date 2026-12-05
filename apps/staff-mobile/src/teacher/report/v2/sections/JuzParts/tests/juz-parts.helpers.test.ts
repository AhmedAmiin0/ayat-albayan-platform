import { emptyContent } from '@ab/shared';
import { juzLabel, juzPartViews } from '@/teacher/report/v2/sections/JuzParts/juz-parts.helpers';

test('a juz reads by its number and common name', () => {
  expect(juzLabel(1)).toBe('الجزء 1 (الم)');
  expect(juzLabel(30)).toBe('الجزء 30 (عم)');
});

test('a track’s juz parts keep their index in content.juzParts and their order', () => {
  const content = {
    ...emptyContent(),
    juzParts: [
      { kind: 'new' as const, juz: 30, grade: null },
      { kind: 'revision' as const, juz: 1, grade: 'good' as const },
      { kind: 'new' as const, juz: 29, grade: null },
    ],
  };
  expect(juzPartViews(content, 'new')).toEqual([
    { index: 0, part: { kind: 'new', juz: 30, grade: null }, label: 'الجزء 30 (عم)' },
    { index: 2, part: { kind: 'new', juz: 29, grade: null }, label: 'الجزء 29 (تبارك)' },
  ]);
  expect(juzPartViews(content, 'recited')).toEqual([]);
});
