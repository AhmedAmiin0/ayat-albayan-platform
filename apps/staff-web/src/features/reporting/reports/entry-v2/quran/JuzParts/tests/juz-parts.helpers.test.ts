import { addJuzParts, emptyContent } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import {
  dropJuzAt,
  gradeJuzAt,
} from '@/features/reporting/reports/entry-v2/quran/JuzParts/juz-parts.helpers';

const content = addJuzParts(emptyContent(), { kind: 'new', juz: [30, 29] });

describe('juz part edits', () => {
  it('grades only the juz part at the index', () => {
    expect(gradeJuzAt(1, 'excellent')(content).juzParts).toEqual([
      { kind: 'new', juz: 30, grade: null },
      { kind: 'new', juz: 29, grade: 'excellent' },
    ]);
  });

  it('a grade for an index that is gone leaves the content as it is', () => {
    expect(gradeJuzAt(5, 'excellent')(content)).toBe(content);
  });

  it('removes the juz part at the index', () => {
    expect(dropJuzAt(0)(content).juzParts).toEqual([{ kind: 'new', juz: 29, grade: null }]);
  });
});
