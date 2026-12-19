import type { LessonCallPort } from '../push/lesson-call/lesson-call.port';
import type { ShowCallParams } from '../push/lesson-call/lesson-call.types';

export const RING_ID = '33333333-3333-4333-8333-333333333333';
export const LESSON_ID = '11111111-1111-4111-8111-111111111111';
export const STUDENT_ID = '22222222-2222-4222-8222-222222222222';

/** A data-only `lesson_call` push as the phone receives it: every value a string. */
export function aCallPush(over: Record<string, string> = {}): Record<string, string> {
  return {
    kind: 'lesson_call',
    ringId: RING_ID,
    lessonId: LESSON_ID,
    studentId: STUDENT_ID,
    direction: 'to_student',
    callerName: 'أ. مريم',
    startsAt: '2026-12-18T10:00:00.000Z',
    lessonLabel: 'حفظ',
    token: 't'.repeat(43),
    ringSeconds: '30',
    ...over,
  };
}

/** A ring as the handler hands it to the port. */
export function aShowCall(over: Partial<ShowCallParams> = {}): ShowCallParams {
  return {
    ringId: RING_ID,
    url: `ayatalbayan://room/lesson/${LESSON_ID}`,
    declineUrl: `http://localhost:3000/public/lesson-rings/${RING_ID}/decline`,
    answerUrl: `http://localhost:3000/public/lesson-rings/${RING_ID}/answer`,
    token: 't'.repeat(43),
    title: 'title',
    body: 'body',
    channelName: 'channel',
    callerName: 'أ. مريم',
    ringSeconds: 30,
    props: {},
    ...over,
  };
}

/** A port that records what it was asked, available like an Android build with the module. */
export function fakePort(): jest.Mocked<LessonCallPort> {
  return {
    available: true,
    show: jest.fn(),
    cancel: jest.fn(),
    canFullScreen: jest.fn(async () => true),
    openFullScreenSettings: jest.fn(),
    answer: jest.fn(),
    decline: jest.fn(),
  };
}
