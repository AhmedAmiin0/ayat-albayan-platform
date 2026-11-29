import type { ConfigEntryConflict } from '@ab/settings';
import { ApiError } from '@ab/web-kit';
import { serverMessage } from './save-result';
import { conflictSchema, errorCodeSchema } from './save-answer.schemas';

// How a refused PATCH reads (docs/26 §2f): 409 conflict or owned_by_module, 428, else failed save.

export type RowStatus =
  | { state: 'idle' }
  | { state: 'saving' }
  | { state: 'failed'; message?: string | undefined }
  | { state: 'moved' }
  | { state: 'conflict'; conflict: ConfigEntryConflict; mine: unknown };

/** saved; moved (owned); failed; conflict (the row waits for a choice); confirm (typed text). */
export type SaveEnd = 'saved' | 'moved' | 'failed' | 'conflict' | 'confirm';

export const IDLE: RowStatus = { state: 'idle' };

const codeOf = (body: unknown): unknown => errorCodeSchema.safeParse(body).data?.code;

/** Is this a 409 `conflict` body with the newer facts? */
export const isConflict = (body: unknown): boolean => conflictSchema.safeParse(body).success;

export interface FailureInput {
  /** The value this save sent, shown on the conflict row. */
  mine: unknown;
  /** Was a typed confirmation sent? A 428 then means it did not match. */
  typed: boolean;
}

interface SaveFailure {
  status: RowStatus;
  end: SaveEnd;
}

type Refusal = (error: ApiError, input: FailureInput) => SaveFailure | undefined;

const conflictRefusal: Refusal = (error, input) => {
  const conflict = conflictSchema.safeParse(error.body).data;
  if (error.status !== 409 || !conflict) return undefined;
  return { status: { state: 'conflict', conflict, mine: input.mine }, end: 'conflict' };
};

const ownedRefusal: Refusal = (error) =>
  error.status === 409 && codeOf(error.body) === 'owned_by_module'
    ? { status: { state: 'moved' }, end: 'moved' }
    : undefined;

const confirmRefusal: Refusal = (error, input) =>
  error.status === 428 && !input.typed ? { status: IDLE, end: 'confirm' } : undefined;

const REFUSALS: readonly Refusal[] = [conflictRefusal, ownedRefusal, confirmRefusal];

/** The row's status and the save's end for a refused save. */
export function saveFailure(error: unknown, input: FailureInput): SaveFailure {
  const failed: SaveFailure = {
    status: { state: 'failed', message: serverMessage(error) },
    end: 'failed',
  };
  if (!(error instanceof ApiError)) return failed;
  return REFUSALS.map((refusal) => refusal(error, input)).find(Boolean) ?? failed;
}
