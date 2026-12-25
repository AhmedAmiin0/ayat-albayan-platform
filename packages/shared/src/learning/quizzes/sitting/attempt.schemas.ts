import { z } from 'zod';
import { instant } from '@ab/core';
import { quizAnswer } from '../questions';

/** `waiting`: a person has to read an answer. `marked`: the teacher has not released it yet. */
export const attemptState = z.enum(['open', 'handed_in', 'waiting', 'marked', 'released', 'void']);
export type AttemptState = z.infer<typeof attemptState>;

export const closedBy = z.enum(['person', 'clock']);
export type ClosedBy = z.infer<typeof closedBy>;

/** Extra time of one child, in percent of the clock. */
export const extraPct = z.literal([0, 25, 50, 100]);
export type ExtraPct = z.infer<typeof extraPct>;

/** How often a child may sit it, and the minutes of its clock. */
export const triesCount = z.int().min(1).max(5);
export const clockMinutes = z.int().min(1).max(180);

/** Who reads a result: a family sees nothing of what the teacher has not told yet. */
export const resultReader = z.enum(['family', 'staff']);
export type ResultReader = z.infer<typeof resultReader>;

export const questionNo = z.int().min(1).max(40);

export const sentAnswer = z.strictObject({
  question_no: questionNo,
  made_at: instant,
  answer: quizAnswer,
});
export type SentAnswer = z.infer<typeof sentAnswer>;

/** In the order the child is told them: what nobody can change comes first. */
export const startRefusalCode = z.enum([
  'taken_off',
  'stopped',
  'not_open_yet',
  'closed',
  'no_tries_left',
]);
export type StartRefusal = z.infer<typeof startRefusalCode>;
