import { pipelineMoveRefusalSchema } from '@ab/shared';
import { ApiError } from '@ab/web-kit';
import type { MoveFailure } from './pipeline.types';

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
