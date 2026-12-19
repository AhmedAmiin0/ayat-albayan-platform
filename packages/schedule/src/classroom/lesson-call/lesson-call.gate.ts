import { joinWindow } from '../join-window/join-window';
import { lessonWindow } from '../lesson-window';
import type { LessonCallRefusal } from './lesson-call.schemas';
import type { LessonCallGateInput } from './lesson-call.types';

type Check = (input: LessonCallGateInput) => boolean;

const windowShut: Check = (i) =>
  Boolean(i.lesson.room_ended_at) ||
  lessonWindow(i.lesson, i.now).state !== 'open' ||
  joinWindow(i.lesson, i.now, i.joinWindow).state !== 'open';

/** The checks in the order the answer names them (docs/79 §2): the first that fails wins. */
const CHECKS: readonly (readonly [LessonCallRefusal, Check])[] = [
  ['call_disabled', (i) => !i.enabled],
  ['call_window_closed', windowShut],
  ['already_in_room', (i) => i.calleeInRoom],
  ['daily_limit', (i) => i.used >= i.max],
];

/** null: a ring may start now. The DB's unique day key still has the last word on the limit. */
export function lessonCallGate(input: LessonCallGateInput): LessonCallRefusal | null {
  return CHECKS.find(([, fails]) => fails(input))?.[0] ?? null;
}

export const ringsLeft = (used: number, max: number): number => Math.max(0, max - used);

/** The day's next ring number (1..max), or null when the day is spent. */
export const nextRingSeq = (used: number, max: number): number | null =>
  used < max ? used + 1 : null;
