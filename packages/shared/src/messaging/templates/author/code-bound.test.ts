import { describe, expect, it } from 'vitest';
import { boundParams, codeBoundProblem, isCodeBound } from './code-bound';

const link = { type: 'url', url: 'https://meet.google.com/{{1}}' };
const reply = { type: 'quick_reply' };

describe('code-bound templates', () => {
  it('covers the producers, the sign-in code, the rating and the CRM alert', () => {
    for (const key of ['lesson_reminder', 'booking_confirmation', 'teacher_lesson_v3', 'report_ready',
      'renewal_due', 'lesson_join_link', 'lesson_feedback_request', 'account_code', 'lesson_rating',
      'teacher_lesson_v2']) expect([key, isCodeBound(key)]).toEqual([key, true]);
    expect(isCodeBound('free_trial_invite')).toBe(false);
    expect(isCodeBound('summer_offer')).toBe(false);
  });

  it('allows new words with the same variables and buttons', () => {
    const shape = { params: 2, buttons: [link, reply] };
    expect(codeBoundProblem(shape, { params: 2, buttons: [{ ...link }, { ...reply }] })).toBeNull();
  });

  it('refuses another number of variables', () => {
    expect(codeBoundProblem({ params: 2, buttons: [] }, { params: 3, buttons: [] })).toBe('code_bound_variables');
    expect(codeBoundProblem({ params: 2, buttons: [] }, { params: 1, buttons: [] })).toBe('code_bound_variables');
  });

  it('refuses a button added, removed, retyped, reordered or relinked', () => {
    const before = { params: 1, buttons: [link, reply] };
    const cases = [
      [link, reply, reply],
      [link],
      [reply, link],
      [reply, reply],
      [{ type: 'url', url: 'https://example.org/{{1}}' }, reply],
    ];
    for (const buttons of cases) expect(codeBoundProblem(before, { params: 1, buttons })).toBe('code_bound_buttons');
  });
});

describe('boundParams: the variables the code fills', () => {
  it("lesson_join_link: the student and the lesson's weekday, date and time, whatever its row says", () => {
    const declared = ['student_name', 'lesson_when'];
    expect(boundParams('lesson_join_link', ['student_name'])).toEqual(declared);
    expect(boundParams('lesson_join_link', declared)).toEqual(declared);
  });

  it("any other template keeps its row's own list", () => {
    expect(boundParams('booking_confirmation', ['student_names', 'lesson_when']))
      .toEqual(['student_names', 'lesson_when']);
    expect(boundParams('summer_offer', ['var_1'])).toEqual(['var_1']);
    expect(boundParams('toString', ['var_1'])).toEqual(['var_1']);
  });
});
