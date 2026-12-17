import { attendYes } from './attend-tap';
import { ATTEND_NO, ATTEND_YES } from './ring-channel';

const LESSON = '11111111-1111-4111-8111-111111111111';
const STUDENT = '22222222-2222-4222-8222-222222222222';
const tap = (actionIdentifier: string, data: unknown) => ({
  actionIdentifier,
  notification: { request: { content: { data } } },
});

test('the attend button on an ask or a ring: the lesson, and the family’s student when named', () => {
  expect(attendYes(tap(ATTEND_YES, { kind: 'lesson_attend_ring', lessonId: LESSON }))).toEqual({
    kind: 'lesson_attend_ring',
    lessonId: LESSON,
  });
  const ask = { kind: 'lesson_attend_ask', lessonId: LESSON, studentId: STUDENT };
  expect(attendYes(tap(ATTEND_YES, ask))).toMatchObject({ lessonId: LESSON, studentId: STUDENT });
});

test('the body tap, the decline button, another kind, a bad id or a malformed response: null', () => {
  const data = { kind: 'lesson_attend_ring', lessonId: LESSON };
  expect(attendYes(tap('expo.modules.notifications.actions.DEFAULT', data))).toBeNull();
  expect(attendYes(tap(ATTEND_NO, data))).toBeNull();
  expect(attendYes(tap(ATTEND_YES, { ...data, kind: 'lesson_starting' }))).toBeNull();
  expect(attendYes(tap(ATTEND_YES, { ...data, lessonId: '../x' }))).toBeNull();
  for (const bad of [null, undefined, {}, { actionIdentifier: ATTEND_YES }, 'x'])
    expect(attendYes(bad)).toBeNull();
});
