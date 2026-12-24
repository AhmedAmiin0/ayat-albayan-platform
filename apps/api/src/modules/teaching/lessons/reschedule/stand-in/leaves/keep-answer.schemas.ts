import { z } from 'zod';

/** What keep_lesson_in_leave answers. */
const KEEP_ANSWERS = ['kept', 'already', 'not_in_leave', 'closed', 'started'] as const;
export const keepAnswerSchema = z.enum(KEEP_ANSWERS);
export type KeepAnswer = z.infer<typeof keepAnswerSchema>;

const refusalSchema = z.object({ status: z.int(), code: z.string() });

/** The refusal an answer is; null: the lesson stays as usual. */
export const KEEP_REFUSALS = z
  .record(keepAnswerSchema, refusalSchema.nullable())
  .readonly()
  .decode({
    kept: null,
    already: null,
    not_in_leave: { status: 404, code: 'not_in_leave' },
    closed: { status: 409, code: 'invalid_transition' },
    started: { status: 409, code: 'lesson_started' },
  });
