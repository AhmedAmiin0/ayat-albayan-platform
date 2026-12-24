import type { EventKind } from '@ab/shared';
import { z } from 'zod';
import { TEACHER_LESSON_WRITE_KEYS } from '../teacher-calls';

const KIND = 'lesson.stand_in_set' satisfies EventKind;
const eventSchema = z.object({ kind: z.literal(KIND) });

/** A stand-in is a lesson write: every lesson read, both teachers' weeks and their students. */
export const lessonDecisionKeys = (): (readonly unknown[])[] => [...TEACHER_LESSON_WRITE_KEYS];

/** An unknown or malformed event refreshes nothing. */
export const standInStaleKeys = (payload: unknown): (readonly unknown[])[] =>
  eventSchema.safeParse(payload).success ? lessonDecisionKeys() : [];
