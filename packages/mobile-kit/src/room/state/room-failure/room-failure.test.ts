import { ApiError } from '../../../lib/http/api';
import { t } from '../../../lib/i18n/i18n';
import { classroomError, roomFailure } from './room-failure';

const E = t.classroom.error;
const LESSON = { kind: 'lesson' } as const;
const MEETING = { kind: 'meeting' } as const;
const refused = (code: string) => new ApiError(403, { code });

test('a refusal is said by its code; an unknown or absent one is a problem to try again', () => {
  expect(classroomError(refused('lesson_ended'))).toBe(E.lesson_ended);
  expect(classroomError(refused('boom'))).toBe(E.unknown);
  expect(classroomError(new ApiError(500))).toBe(E.unknown);
});

test('the same refusal is a lesson’s in a lesson and a meeting’s in a meeting', () => {
  expect(roomFailure(refused('join_closed'), LESSON)).toBe(E.join_closed);
  expect(roomFailure(refused('join_closed'), MEETING)).toBe(t.meetings.internal.refusal.closed);
});

test('what the API did not answer is a failed connection in both', () => {
  const offline = new TypeError('Network request failed');
  expect(roomFailure(offline, LESSON)).toBe(E.connect_failed);
  expect(roomFailure(offline, MEETING)).toBe(E.connect_failed);
});
