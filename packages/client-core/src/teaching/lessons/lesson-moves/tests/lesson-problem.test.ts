import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../../core/http';
import { teacherLessonProblem } from '../lesson-problem';

describe('teacherLessonProblem', () => {
  it.each([
    ['conflict', new ApiError(409, { code: 'conflict', conflicts: [] })],
    ['lesson_started', new ApiError(409, { code: 'lesson_started' })],
    ['date_in_past', new ApiError(400, { code: 'date_in_past' })],
    [
      'date_in_past',
      new ApiError(400, { code: 'validation_failed', issues: [{ message: 'date_in_past' }] }),
    ],
    ['proposal_decided', new ApiError(409, { code: 'proposal_decided' })],
    ['outside_lesson_window', new ApiError(403, { code: 'outside_lesson_window' })],
    ['invalid_transition', new ApiError(409, { code: 'invalid_transition', from: 'cancelled_by_admin' })],
    ['invalid_transition', new ApiError(409, { code: 'lesson_closed' })],
    ['request_not_found', new ApiError(404, { code: 'request_not_found' })],
  ])('reads %s from the API answer', (problem, error) => {
    expect(teacherLessonProblem(error)).toBe(problem);
  });

  it('a 403 without a known code is forbidden', () => {
    expect(teacherLessonProblem(new ApiError(403, { code: 'forbidden' }))).toBe('forbidden');
  });

  it.each([
    ['an unknown code', new ApiError(500, { code: 'boom' })],
    ['a network error', new TypeError('Network request failed')],
    ['nothing', null],
  ])('anything else (%s) is a plain failure', (_, error) => {
    expect(teacherLessonProblem(error)).toBe('failed');
  });
});
