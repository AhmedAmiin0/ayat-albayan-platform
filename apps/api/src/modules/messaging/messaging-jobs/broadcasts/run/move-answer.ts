import type { PostgrestError } from '@supabase/supabase-js';
import { z } from 'zod';
import { pgError } from '@/common/db/errors';
import { conflict, httpError, notFound } from '@/common/http/errors';

const moveAnswerSchema = z.object({
  changed: z.boolean(),
  code: z.string().default('state_changed'),
  state: z.string().optional(),
  version: z.int().optional(),
});

const raisedSchema = z.enum(['estimate_changed', 'empty_audience', 'view_not_usable']);

/** The move's own refusals (P0001 / 22023 with their word) and their HTTP status. */
const RAISED = z.record(raisedSchema, z.int()).readonly().decode({
  estimate_changed: 409,
  empty_audience: 409,
  view_not_usable: 400,
});

/** estimate_changed: the count changed between the review and the press (rule 9). */
export const countChanged = (error: PostgrestError | null): boolean =>
  error?.message === 'estimate_changed';

function failure(error: PostgrestError): Error {
  const named = raisedSchema.safeParse(error.message);
  return named.success ? httpError(RAISED[named.data], named.data) : pgError(error);
}

function refusal(answer: z.infer<typeof moveAnswerSchema>): Error {
  if (answer.code === 'not_found') return notFound('broadcast_not_found');
  return conflict(answer.code, { state: answer.state, version: answer.version });
}

/** crm_broadcast_move's answer as the route's: the state now, or the refusal by name. */
export function moveResult(input: { data: unknown; error: PostgrestError | null }) {
  if (input.error !== null) throw failure(input.error);
  const answer = moveAnswerSchema.parse(input.data);
  if (!answer.changed) throw refusal(answer);
  return { state: answer.state, version: answer.version };
}
