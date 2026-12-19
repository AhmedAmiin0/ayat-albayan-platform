import { lessonCallPushDataSchema } from '@ab/schedule';
import { staffCallLink } from './call-link';

const LESSON = '11111111-1111-4111-8111-111111111111';
const STUDENT = '22222222-2222-4222-8222-222222222222';
const ring = lessonCallPushDataSchema.parse({
  kind: 'lesson_call',
  ringId: '33333333-3333-4333-8333-333333333333',
  lessonId: LESSON,
  studentId: STUDENT,
  direction: 'to_teacher',
  callerName: 'ولي الأمر',
  startsAt: '2026-12-18T10:00:00.000Z',
  lessonLabel: 'حفظ',
  token: 't'.repeat(43),
  ringSeconds: '30',
});

test('answering opens the lesson room (app/room/[kind]/[id]) with that student’s chat', () => {
  expect(staffCallLink(ring)).toBe(`ayatalbayan://room/lesson/${LESSON}?student=${STUDENT}`);
});
