import { isClosedLesson, lessonAcademyDefault, meetingModeOf, usesPlatform } from '@ab/schedule';
import type { FamilyJoinState } from '@ab/shared';
import { storedLink } from '@/modules/teaching/lesson-links/join-target';
import type { FamilyLesson, FamilyTarget, FamilyTargetContext } from './family-target.types';
import type { FamilyWay } from './family-way.schemas';

/** docs/71 Part 3: the family's window opens 15 minutes before the start. */
const OPENS_BEFORE_MS = 15 * 60_000;

interface Times {
  now: number;
  opens: number;
  ends: number;
  /** Past the end, our classroom stays open while the teacher keeps it (docs/72 Part 7 item 3). */
  kept: boolean;
}

/** The first matching state wins; none matching is 'open' (both edges inclusive). */
const STATES: readonly (readonly [FamilyJoinState, (t: Times) => boolean])[] = [
  ['early', (t) => t.now < t.opens],
  ['ended', (t) => t.now > t.ends && !t.kept],
];

interface WayInput {
  lesson: FamilyLesson;
  ctx: FamilyTargetContext;
  link: string | null;
}

const onPlatform = (lesson: FamilyLesson, ctx: FamilyTargetContext): boolean =>
  usesPlatform(
    meetingModeOf(lesson.meeting_mode),
    lessonAcademyDefault(lesson.package, ctx.academy),
  );

const inClassroom = ({ lesson, ctx }: WayInput): boolean =>
  ctx.inApp && ctx.classroom && onPlatform(lesson, ctx);

/** Only our own classroom is kept: a Meet link's room is not ours to see. */
const keptOpen = (ctx: FamilyTargetContext, way: FamilyWay): boolean =>
  ctx.back && way === 'classroom';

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
  const input = { lesson, ctx, link: storedLink(lesson.meeting_link) };
  const way = WAYS.find(([, applies]) => applies(input))?.[0] ?? 'none';
  const ends = Date.parse(lesson.ends_at);
  const times = { now: ctx.now.getTime(), opens, ends, kept: keptOpen(ctx, way) };
  return {
    state: stateOf(lesson, times),
    opens_at: new Date(opens).toISOString(),
    way,
    link: input.link,
  };
}
