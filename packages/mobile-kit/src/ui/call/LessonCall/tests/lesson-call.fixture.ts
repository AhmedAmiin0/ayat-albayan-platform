import { fireEvent, type screen } from '@testing-library/react-native';
import type { LessonCallProps } from '../LessonCall.types';

type Host = ReturnType<typeof screen.getByTestId>;

/** A teacher ringing a student at 16:00 UTC (19:00 in Riyadh), on the dark board in Arabic. */
export function aLessonCall(over: Partial<LessonCallProps> = {}): LessonCallProps {
  return {
    callerName: 'محمد',
    direction: 'to_student',
    startsAt: '2026-12-18T16:00:00Z',
    lessonLabel: 'حفظ جديد',
    ringSeconds: 30,
    scheme: 'dark',
    locale: 'ar',
    timeZone: 'Asia/Riyadh',
    onAnswer: jest.fn(),
    onDecline: jest.fn(),
    ...over,
  };
}

const record = (x: { start: number; now: number; at: number }) => ({
  touchActive: true,
  startPageX: x.start,
  startPageY: 0,
  startTimeStamp: 1,
  currentPageX: x.now,
  currentPageY: 0,
  currentTimeStamp: x.at,
  previousPageX: x.start,
  previousPageY: 0,
  previousTimeStamp: 1,
});

const touch = (x: { start: number; now: number; at: number }) => ({
  nativeEvent: { touches: [], changedTouches: [] },
  touchHistory: {
    touchBank: [record(x)],
    numberActiveTouches: 1,
    indexOfSingleActiveTouch: 0,
    mostRecentTimeStamp: x.at,
  },
});

/** A finger on the knob moved `dx` pt sideways (physical: negative is leftward), then lifted. */
export async function swipe(knob: Host, dx: number): Promise<void> {
  const start = 200;
  await fireEvent(knob, 'responderGrant', touch({ start, now: start, at: 1 }));
  await fireEvent(knob, 'responderMove', touch({ start, now: start + dx, at: 2 }));
  await fireEvent(knob, 'responderRelease', touch({ start, now: start + dx, at: 2 }));
}

/** The slider's track laid out at `width` pt. */
export async function layOut(track: Host, width: number): Promise<void> {
  await fireEvent(track, 'layout', { nativeEvent: { layout: { x: 0, y: 0, width, height: 76 } } });
}
