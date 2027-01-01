import { wallInstant, zonedPartsIn } from '@ab/time';
import type { TeacherMoveInput } from '../teacher-calls';
import type { MoveForm, MoveValue } from './move-time.types';

// A lesson's new time is a day and a 15-minute wall clock picked in the viewer's zone (rule 6:
// never free text), sent as the UTC instant; the server decides whether it is in the past.

const STEP_MIN = 15;
const DAY_MIN = 24 * 60;
const pad = (n: number): string => String(n).padStart(2, '0');
const hhmmOf = (minute: number): string => `${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`;

/** "00:00" … "23:45"; an off-grid `current` (a lesson at 10:10) is kept, in order. */
export function quarterHours(current = ''): string[] {
  const all = Array.from({ length: DAY_MIN / STEP_MIN }, (_, i) => hhmmOf(i * STEP_MIN));
  return !current || all.includes(current) ? all : [...all, current].sort();
}

/** A stored instant on the viewer's clock (the form's first value). */
export function moveValueOf(iso: string, tz: string): MoveValue {
  const { date, time } = zonedPartsIn(new Date(iso), tz);
  return { date, time };
}

/** The UTC instant of the picked wall clock; null until both parts are picked. */
export function moveStartsAt(value: MoveValue, tz: string): string | null {
  const picked = value.date !== '' && value.time !== '';
  return picked ? wallInstant(value.date, value.time, tz).toISOString() : null;
}

/** The first day the picker offers: the server's today in the viewer's zone. */
export const moveFloorDate = (serverNow: Date, tz: string): string =>
  zonedPartsIn(serverNow, tz).date;

/**
 * The move to send: the picked time as UTC and the reason trimmed; null until both parts are
 * picked, and while they are the time the lesson has (the family would be told of no change).
 */
export function moveInput(form: MoveForm): TeacherMoveInput | null {
  const startsAt = moveStartsAt(form.value, form.tz);
  const moved = startsAt !== null && Date.parse(startsAt) !== Date.parse(form.from);
  return moved ? { id: form.lessonId, startsAt, reason: form.reason.trim() } : null;
}
