import type { EventKind } from '@ab/shared';
import type { QueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { TEACHER_LESSON_WRITE_KEYS } from '../teacher-calls';

/** Sent on the staff inbox topic when a lesson changes its teacher; its payload holds ids only. */
export const STAND_IN_LIVE_EVENT = 'stand_in_changed';

const KIND = 'lesson.stand_in_set' satisfies EventKind;
const eventSchema = z.object({ kind: z.literal(KIND) });

/** A stand-in is a lesson write: every lesson read, both teachers' weeks and their students. */
export const lessonDecisionKeys = (): (readonly unknown[])[] => [...TEACHER_LESSON_WRITE_KEYS];

/** An unknown or malformed event refreshes nothing. */
export const standInStaleKeys = (payload: unknown): (readonly unknown[])[] =>
  eventSchema.safeParse(payload).success ? lessonDecisionKeys() : [];

export const refreshStandIns = async (client: QueryClient, payload: unknown): Promise<void> => {
  const stale = standInStaleKeys(payload);
  await Promise.all(stale.map((queryKey) => client.invalidateQueries({ queryKey })));
};
