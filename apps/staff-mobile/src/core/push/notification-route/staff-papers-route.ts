import { opensStaffPapers } from '@ab/shared';
import { pushKind } from '@/core/push/push-data';
import type { PushTree } from './push-tree.types';

const PAPERS: Readonly<Record<PushTree, string>> = {
  admin: '/more/account/papers',
  teacher: '/teacher/more/account/papers',
  sales: '/sales/more/account/papers',
  assistant: '/assistant/more/account/papers',
};

/** The own papers in the tree the app is in: everybody on the staff has them, no right needed. */
export const staffPapersRoute = (tree: PushTree, data: unknown): string | null =>
  pushKind(data) !== null && opensStaffPapers(data) ? PAPERS[tree] : null;
