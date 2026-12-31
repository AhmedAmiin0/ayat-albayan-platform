import { canJoinMeeting, meetingState, meetingWindow } from '@ab/schedule';
import { SETTING_DEFAULTS } from '@ab/settings';
import type { RunningMeeting } from '@ab/shared';
import { localDateIn } from '@ab/time';
import type { OpenMeetingRow, OpenMeetingsOf, RunningRules } from './portal-meetings.types';

const MIN_MS = 60_000;
/** Wide enough for «today» in any zone. */
const AHEAD_MS = 2 * 86_400_000;

const iso = (ms: number): string => new Date(ms).toISOString();

/** settings.meeting_max_minutes; 0 only stops the job that ends meetings, so the default stands. */
export const maxMinutesOf = (setting: number): number =>
  setting > 0 ? setting : SETTING_DEFAULTS.meeting_max_minutes;

export const openMeetingsOf = (studentId: string, rules: RunningRules): OpenMeetingsOf => {
  const now = rules.now.getTime();
  return {
    studentId,
    instantSince: iso(now - rules.maxMinutes * MIN_MS),
    endsAfter: iso(now - rules.win.closesAfterMin * MIN_MS),
    startsBefore: iso(now + AHEAD_MS),
  };
};

/** A scheduled meeting's window; an instant one runs from its creation for as long as it lasts. */
function windowOf(row: OpenMeetingRow, r: RunningRules) {
  const { opens_at, closes_at } = meetingWindow(row, r.now, r.win) ?? {
    opens_at: iso(Date.parse(row.created_at)),
    closes_at: iso(Date.parse(row.created_at) + r.maxMinutes * MIN_MS),
  };
  return { opens_at, closes_at };
}

const toRunning = (row: OpenMeetingRow, r: RunningRules): RunningMeeting => {
  const { id, title, starts_at, planned_end_at } = row;
  return { id, title, starts_at, planned_end_at, ...windowOf(row, r) };
};

const byOpening = (a: RunningMeeting, b: RunningMeeting): number =>
  Date.parse(a.opens_at) - Date.parse(b.opens_at);

/**
 * The meeting a child's chat offers (docs/81 §3): the joinable one that opened last, else the next
 * to open today, else none. Joinable is the join's own rule (canJoinMeeting), so the two agree;
 * an instant meeting past the longest a meeting lasts is left out as forgotten.
 */
export function runningMeeting(
  rows: readonly OpenMeetingRow[],
  rules: RunningRules,
): RunningMeeting | null {
  const { now, tz, win } = rules;
  const today = localDateIn(now, tz);
  const live = rows.filter((row) => meetingState(row, now, win) === 'open');
  const offers = live
    .map((row) => ({ ...toRunning(row, rules), joinable: canJoinMeeting(row, now, win) }))
    .filter((m) => now.getTime() <= Date.parse(m.closes_at))
    .toSorted(byOpening);
  const pick =
    offers.findLast((m) => m.joinable) ??
    offers.find((m) => localDateIn(new Date(m.opens_at), tz) === today);
  if (!pick) return null;
  const { joinable: _joinable, ...running } = pick;
  return running;
}
