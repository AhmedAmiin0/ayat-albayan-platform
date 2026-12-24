import { ApiError, t } from '@ab/web-kit';
import { describe, expect, it } from 'vitest';
import {
  HALA,
  HUDA,
  MARYAM,
  OMAR,
  YUSUF,
} from '@/features/teaching/schedule/stand-in/testing/stand-in.fixtures';
import {
  decisionErrorText,
  familyReadsText,
  reasonText,
  rowNames,
} from '@/features/teaching/schedule/stand-in/decisions';

const R = t.hr.standIn.web.reasons;
const CLOCK = { cycle: '12', locale: 'ar', tz: 'Asia/Riyadh' } as const;
const person = { avatar_url: null, is_regular: false, taught_before: false };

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

describe('what the family reads', () => {
  it('names the student, the day and the stand-in', () => {
    const text = familyReadsText(YUSUF, OMAR.name);
    expect(text).toContain('يوسف أحمد');
    expect(text).toContain('الأحد 17 يناير');
    expect(text).toContain(OMAR.name);
    expect(text).not.toMatch(/[{}]/);
  });

  it('the day is the one where the family lives', () => {
    const students = YUSUF.lesson.students.map((s) => ({ ...s, tz: 'Pacific/Auckland' }));
    const far = { ...YUSUF, lesson: { ...YUSUF.lesson, students } };
    expect(familyReadsText(far, OMAR.name)).toContain('الاثنين 18 يناير');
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

describe('why a decision was refused', () => {
  const said = (body: unknown) => decisionErrorText(new ApiError(409, body), CLOCK);

  it('the girls’ rule and a request without an answer, in words of this page', () => {
    expect(said({ code: 'gender_rule' })).toBe(t.hr.standIn.errors.gender_rule);
    expect(said({ code: 'proposal_pending' })).toBe(t.hr.standIn.errors.proposal_pending);
  });

  it('a clash says which one and when', () => {
    const conflicts = [{ kind: 'teacher_busy', startsAt: YUSUF.lesson.starts_at }];
    expect(said({ code: 'conflict', conflicts })).toContain('6:00 م');
  });

  it('a clash without its lines, an unknown code and no answer still say something', () => {
    expect(said({ code: 'conflict', conflicts: [] })).not.toBe('');
    expect(said({ code: 'zzz' })).toBe(t.common.error);
    expect(decisionErrorText(new TypeError('fetch failed'), CLOCK)).toBe(t.common.error);
  });
});
