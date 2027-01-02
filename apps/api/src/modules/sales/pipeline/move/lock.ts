import type { PipelineLock } from '@ab/shared';
import type { LockInput } from './board-move.types';

const mayMoveAny = ({ base, enforced }: LockInput): boolean => base === 'admin' || !enforced;

/**
 * Why a sales viewer may not move this lead while ownership is enforced, from the row's own
 * leads.assigned_to (the commission owner, not the chat's owner); null when she may.
 */
export function lockOf(input: LockInput): PipelineLock | null {
  if (mayMoveAny(input) || input.assignedTo === input.viewer) return null;
  return input.assignedTo === null ? 'no_owner' : 'other_owner';
}
