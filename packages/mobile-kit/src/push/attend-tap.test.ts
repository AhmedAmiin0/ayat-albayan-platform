import { attendYes } from './attend-tap';
import { ATTEND_NO, ATTEND_YES } from './ring-channel';

const LESSON = '11111111-1111-4111-8111-111111111111';
const STUDENT = '22222222-2222-4222-8222-222222222222';

test('«سأحضر» on an ask or a ring: the lesson, and the family’s student when named', () => {
  expect(attendYes(ATTEND_YES, { kind: 'lesson_attend_ring', lessonId: LESSON })).toEqual({
    kind: 'lesson_attend_ring',
    lessonId: LESSON,
  });
  expect(attendYes(ATTEND_YES, { kind: 'lesson_attend_ask', lessonId: LESSON, studentId: STUDENT }))
    .toMatchObject({ lessonId: LESSON, studentId: STUDENT });
});

test('the body tap, «لن أحضر», another kind or a bad id answers nothing', () => {
  const data = { kind: 'lesson_attend_ring', lessonId: LESSON };
  expect(attendYes('expo.modules.notifications.actions.DEFAULT', data)).toBeNull();
  expect(attendYes(ATTEND_NO, data)).toBeNull();
  expect(attendYes(ATTEND_YES, { ...data, kind: 'lesson_starting' })).toBeNull();
  expect(attendYes(ATTEND_YES, { ...data, lessonId: '../x' })).toBeNull();
  expect(attendYes(ATTEND_YES, null)).toBeNull();
});
