import { isClosedLesson, meetingModeOf, usesPlatform } from '@ab/schedule';
import type { FamilyJoinState } from '@ab/shared';
import { storedLink } from '@/modules/teaching/lesson-links/join-target';
import type {
  FamilyLesson,
  FamilyRoomInput,
  FamilyTarget,
  FamilyTargetContext,
} from './family-target.types';
import type { FamilyWay } from './family-way.schemas';

/** docs/71 Part 3: the family's window opens 15 minutes before the start. */
const OPENS_BEFORE_MS = 15 * 60_000;

interface Times {
  now: number;
  opens: number;
  ends: number;
}

/** The first matching state wins; none matching is 'open' (both edges inclusive). */
const STATES: readonly (readonly [FamilyJoinState, (t: Times) => boolean])[] = [
  ['early', (t) => t.now < t.opens],
  ['ended', (t) => t.now > t.ends],
];

interface WayInput {
  lesson: FamilyLesson;
  ctx: FamilyTargetContext;
  link: string | null;
}

/**
 * The family's way in is our classroom only on a platform lesson while family_meetings_in_app is
 * on and LiveKit is ready (docs/71 Part 3); every other case keeps the stored link. The join route
 * and the portal lesson cards both decide by it.
 */
export const familyInClassroom = (input: FamilyRoomInput): boolean =>
  input.inApp && input.classroom && usesPlatform(meetingModeOf(input.meetingMode), input.auto);

const inClassroom = ({ lesson, ctx }: WayInput): boolean =>
  familyInClassroom({ ...ctx, meetingMode: lesson.meeting_mode });

/** The first matching way wins; none matching is 'none'. */
const WAYS: readonly (readonly [FamilyWay, (w: WayInput) => boolean])[] = [
  ['classroom', inClassroom],
  ['link', (w) => w.link !== null],
];

function stateOf(lesson: FamilyLesson, times: Times): FamilyJoinState {
  const timed = STATES.find(([, applies]) => applies(times))?.[0] ?? 'open';
  return isClosedLesson(lesson.status) ? 'cancelled' : timed;
}

/**
 * Where a family member joins a lesson and whether it is open now. Pure. A platform lesson goes
 * to our classroom only while family_meetings_in_app is on and LiveKit is ready; otherwise every
 * lesson keeps its stored (Meet) link, never a credentialed or non-http(s) one.
 */
export function familyTarget(lesson: FamilyLesson, ctx: FamilyTargetContext): FamilyTarget {
  const opens = Date.parse(lesson.starts_at) - OPENS_BEFORE_MS;
  const times = { now: ctx.now.getTime(), opens, ends: Date.parse(lesson.ends_at) };
  const input = { lesson, ctx, link: storedLink(lesson.meeting_link) };
  const way = WAYS.find(([, applies]) => applies(input))?.[0] ?? 'none';
  return {
    state: stateOf(lesson, times),
    opens_at: new Date(opens).toISOString(),
    way,
    link: input.link,
  };
}
