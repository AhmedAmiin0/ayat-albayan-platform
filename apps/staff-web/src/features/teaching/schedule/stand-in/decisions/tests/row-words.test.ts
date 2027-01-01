import { t } from '@ab/web-kit';
import { describe, expect, it } from 'vitest';
import {
  HALA,
  HUDA,
  MARYAM,
  OMAR,
  YUSUF,
} from '@/features/teaching/schedule/stand-in/testing/stand-in.fixtures';
import { reasonText, rowNames } from '@/features/teaching/schedule/stand-in/decisions';

const R = t.hr.standIn.web.reasons;
const CLOCK = { cycle: '12', locale: 'ar', tz: 'Asia/Riyadh' } as const;
const person = { avatar_url: null, is_regular: false, taught_before: false, has_login: true };

describe('why somebody is proposed', () => {
  it.each([
    [{ ...OMAR, ...person, is_regular: true, taught_before: true }, R.regular.male],
    [
      { ...HUDA, ...person, taught_before: true },
      R.before.female.replace('{student}', 'مريم أحمد'),
    ],
    [{ ...OMAR, ...person }, R.free.male],
    [{ id: OMAR.id, name: OMAR.name }, R.byHand],
  ])('%o', (who, words) => {
    expect(reasonText(who, MARYAM)).toBe(words);
  });

  it('in a lesson of several, «one of them» when we cannot say who', () => {
    const two = {
      ...MARYAM,
      students: [...MARYAM.students, ...HALA.students],
    };
    expect(reasonText({ ...HUDA, ...person, taught_before: true }, two)).toBe(R.beforeSome.female);
  });
});

describe('a lesson in words', () => {
  it('the student and the hour of the reader', () => {
    expect(rowNames(YUSUF, CLOCK)).toEqual({
      student: 'يوسف أحمد',
      when: 'الأحد 17 يناير 6:00 م',
    });
  });
});
