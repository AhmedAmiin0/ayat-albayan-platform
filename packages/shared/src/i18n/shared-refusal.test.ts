import { describe, expect, it } from 'vitest';
import ar from '../../i18n/ar.json' with { type: 'json' };
import en from '../../i18n/en.json' with { type: 'json' };

const ARABIC = {
  ...{ words: ar, family: 'عائلة أخرى', next: 'ممتدة إلى الباقة التالية' },
  advice: 'عدّلها من الجدول أولًا',
};
const ENGLISH = {
  ...{ words: en, family: 'another family', next: 'running into the next package' },
  advice: 'from the schedule first',
};

// R-SCH-14: a course of one student is refused too, when it runs into the next package.
describe.each([
  ['ar', ARABIC],
  ['en', ENGLISH],
])('%s: a refused course without a name', (_, { words, family, next, advice }) => {
  it('a change, a lesson and a stop say both reasons and where to change them', () => {
    const tables = [words.booking.error, words.lessons.error, words.courseActions.errors];
    for (const { course_unattributed: line } of tables) {
      expect(line).toContain(next);
      expect(line).toContain(advice);
      expect(line).not.toContain(family);
    }
  });
});

it('the lessons booked may be more than those left, so the line never counts them among them', () => {
  for (const line of [ar.lessons.place.packageLeft, ar.lessons.place.packageShort])
    expect(line).not.toContain('منها');
  for (const line of [en.lessons.place.packageLeft, en.lessons.place.packageShort])
    expect(line).not.toContain('of them');
});
