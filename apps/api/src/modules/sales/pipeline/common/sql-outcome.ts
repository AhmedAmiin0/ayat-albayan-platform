import { z } from 'zod';
import { httpError } from '@/common/http/errors';

/** The text outcomes of the deal and pipeline RPCs (migrations 20261230000150 and 160). */
const SQL_OUTCOMES = [
  'created',
  'moved',
  'saved',
  'archived',
  'same',
  'forbidden',
  'not_found',
  'contact_missing',
  'stage_missing',
  'stage_changed',
  'stage_not_empty',
  'pipeline_not_empty',
  'pipeline_in_use',
] as const;
const sqlOutcomeSchema = z.enum(SQL_OUTCOMES);

/** null = done; a null code = the caller's own «not found» code. */
const refusalSchema = z
  .strictObject({ status: z.number().int(), code: z.string().nullable(), stage: z.boolean() })
  .nullable();

const refuse = (status: number, code: string | null, stage = false) => ({ status, code, stage });

const REFUSALS = z
  .record(sqlOutcomeSchema, refusalSchema)
  .readonly()
  .decode({
    created: null,
    moved: null,
    saved: null,
    archived: null,
    same: null,
    forbidden: refuse(403, 'pipeline_forbidden'),
    not_found: refuse(404, null),
    contact_missing: refuse(404, 'contact_missing'),
    stage_missing: refuse(409, 'stage_missing'),
    stage_changed: refuse(409, 'stage_changed', true),
    stage_not_empty: refuse(409, 'stage_not_empty'),
    pipeline_not_empty: refuse(409, 'pipeline_not_empty'),
    pipeline_in_use: refuse(409, 'pipeline_in_use'),
  });

interface OutcomeAsk {
  outcome: string;
  /** The 404 code of this kind of row. */
  missing: string;
  /** The row's stage now, sent with stage_changed. */
  stage?: string | null;
}

/**
 * The outcome when the write was done; otherwise throws its answer. An outcome this build does
 * not know is a 500 (ZodError), never a silent success.
 */
export function doneOrThrow({ outcome, missing, stage = null }: OutcomeAsk): string {
  const parsed = sqlOutcomeSchema.parse(outcome);
  const refusal = REFUSALS[parsed];
  if (refusal === null) return parsed;
  const details = refusal.stage ? { stage } : {};
  throw httpError(refusal.status, refusal.code ?? missing, details);
}
