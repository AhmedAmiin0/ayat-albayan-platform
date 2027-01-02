import { leaveOfNotice } from '@ab/shared';
import { pushKind } from '@/core/push/push-data';
import type { PushTree } from './push-tree.types';

/** The leave with lessons to decide: only the admin tree has its page. */
export const leaveRoute = (tree: PushTree, data: unknown): string | null => {
  const leave = pushKind(data) === null ? null : leaveOfNotice(data);
  return leave !== null && tree === 'admin' ? `/more/leave-lessons/${leave}` : null;
};
