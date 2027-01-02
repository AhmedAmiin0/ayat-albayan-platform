import type { EventKind } from '@ab/shared';
import type { QueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { createThrottle, LIVE_LIST_THROTTLE_MS, type Throttle } from '../../../../messaging/inbox';
import { TEACHER_LESSON_WRITE_KEYS } from '../../teacher-calls';

/** Sent on the staff inbox topic when a lesson changes its teacher; its payload holds ids only. */
export const STAND_IN_LIVE_EVENT = 'stand_in_changed';

const KIND = 'lesson.stand_in_set' satisfies EventKind;
const eventSchema = z.object({ kind: z.literal(KIND) });

/** A stand-in is a lesson write: every lesson read, both teachers' weeks and their students. */
export const lessonDecisionKeys = (): (readonly unknown[])[] => [...TEACHER_LESSON_WRITE_KEYS];

/** An unknown or malformed event refreshes nothing. */
export const standInStaleKeys = (payload: unknown): (readonly unknown[])[] =>
  eventSchema.safeParse(payload).success ? lessonDecisionKeys() : [];

const rounds = new WeakMap<QueryClient, Throttle>();

function roundsOf(client: QueryClient): Throttle {
  const known = rounds.get(client);
  if (known !== undefined) return known;
  const made = createThrottle(() => {
    for (const queryKey of lessonDecisionKeys()) void client.invalidateQueries({ queryKey });
  }, LIVE_LIST_THROTTLE_MS);
  rounds.set(client, made);
  return made;
}

/** One event comes for each lesson of a leave: the first refreshes now, the rest once together. */
export const refreshStandIns = (client: QueryClient, payload: unknown): void => {
  if (standInStaleKeys(payload).length > 0) roundsOf(client).call();
};
