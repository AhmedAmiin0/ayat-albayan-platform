import { attendYes, isAttendPush, isMeetingPush } from './attend-tap';
import { ATTEND_NO, ATTEND_YES } from './ring-channel';

const LESSON = '11111111-1111-4111-8111-111111111111';
const STUDENT = '22222222-2222-4222-8222-222222222222';
const AT = '2026-12-21T12:00:00.000Z';
const tap = (actionIdentifier: string, data: unknown) => ({
  actionIdentifier,
  notification: { request: { content: { data } } },
});

test('the attend button on an ask or a ring: the lesson, and the family’s student when named', () => {
  const ring = { kind: 'lesson_attend_ring', lessonId: LESSON, startsAt: AT };
  expect(attendYes(tap(ATTEND_YES, ring))).toEqual(ring);
  const ask = { kind: 'lesson_attend_ask', lessonId: LESSON, startsAt: AT, studentId: STUDENT };
  expect(attendYes(tap(ATTEND_YES, ask))).toEqual(ask);
});

test('the body tap, the decline button, another kind, a bad id or a malformed response: null', () => {
  const data = { kind: 'lesson_attend_ring', lessonId: LESSON, startsAt: AT };
  expect(attendYes(tap('expo.modules.notifications.actions.DEFAULT', data))).toBeNull();
  expect(attendYes(tap(ATTEND_NO, data))).toBeNull();
  expect(attendYes(tap(ATTEND_YES, { ...data, kind: 'lesson_starting' }))).toBeNull();
  expect(attendYes(tap(ATTEND_YES, { ...data, lessonId: '../x' }))).toBeNull();
  // Without the time it asked about the button cannot tell a moved lesson (docs/76 §5).
  expect(attendYes(tap(ATTEND_YES, { kind: data.kind, lessonId: LESSON }))).toBeNull();
  expect(attendYes(tap(ATTEND_YES, { ...data, startsAt: '2026-12-21 12:00' }))).toBeNull();
  for (const bad of [null, undefined, {}, { actionIdentifier: ATTEND_YES }, 'x'])
    expect(attendYes(bad)).toBeNull();
});

test('an ask or a ring is an attendance push; any other kind or shape is not', () => {
  expect(isAttendPush({ kind: 'lesson_attend_ask', lessonId: LESSON })).toBe(true);
  expect(isAttendPush({ kind: 'lesson_attend_ring' })).toBe(true);
  for (const other of [{ kind: 'lesson_starting' }, {}, null, undefined, 'lesson_attend_ring'])
    expect(isAttendPush(other)).toBe(false);
});

test('only a started meeting’s own kind is a meeting push', () => {
  expect(isMeetingPush({ kind: 'meeting_live', meetingId: LESSON })).toBe(true);
  for (const other of [{ kind: 'meeting_invite' }, { kind: 'lesson_live' }, {}, null, undefined])
    expect(isMeetingPush(other)).toBe(false);
});
