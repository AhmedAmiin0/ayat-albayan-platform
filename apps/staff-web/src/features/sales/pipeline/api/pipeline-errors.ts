import { dealRefusalSchema, pipelineMoveRefusalSchema, pipelinesRefusalSchema } from '@ab/shared';
import { ApiError } from '@ab/web-kit';
import type { DealFailure, MoveFailure } from './pipeline.types';

const GONE = 404;

/** A refused or failed move in one shape the dialog words; never throws. */
export function moveFailureOf(error: unknown): MoveFailure {
  if (!(error instanceof ApiError)) return { code: 'failed' };
  if (error.status === GONE) return { code: 'gone' };
  const body = pipelineMoveRefusalSchema.safeParse(error.body);
  if (!body.success) return { code: 'failed' };
  const { code, stage, reason, at, lock } = body.data;
  return { code, stage, reason, at, lock };
}

/** A refused or failed deal write: 404 gone, a 409 or 403 code, else failed; never throws. */
export function dealFailureOf(error: unknown): DealFailure {
  if (!(error instanceof ApiError)) return { code: 'failed' };
  if (error.status === GONE) return { code: 'gone' };
  const changed = dealRefusalSchema.safeParse(error.body);
  if (changed.success) return { code: 'stage_changed', stage: changed.data.stage };
  const refused = pipelinesRefusalSchema.safeParse(error.body);
  return refused.success ? { code: refused.data.code } : { code: 'failed' };
}
