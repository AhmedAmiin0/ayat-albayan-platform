import { instant, LOCALES, timeZone } from '@ab/core';
import { lessonCallDirectionSchema } from '@ab/schedule';
import { z } from 'zod';
import type { LessonCallProps } from '../../../../ui/call/LessonCall';
import { lessonCallPort } from '../../lesson-call.registry';

const text = z.string().min(1).max(200);

/** What show-params put in the launch options, every value a string (docs/79 §4). */
const launchSchema = z.object({
  callerName: text,
  direction: lessonCallDirectionSchema,
  startsAt: instant,
  lessonLabel: text,
  ringSeconds: z.coerce.number().int().min(1).max(120),
  scheme: z.enum(['light', 'dark']),
  locale: z.enum(LOCALES),
  timeZone,
});

/** The kit screen's props from the launch options; null when they are not a ring's. */
export function launchCall(props: unknown): LessonCallProps | null {
  const parsed = launchSchema.safeParse(props);
  if (!parsed.success) return null;
  return {
    ...parsed.data,
    onAnswer: () => lessonCallPort().answer(),
    onDecline: () => lessonCallPort().decline(),
  };
}
