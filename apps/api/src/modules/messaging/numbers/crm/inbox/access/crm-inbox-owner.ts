import type { CrmInboxPerson, CrmInboxState } from '@ab/shared';
import type { CrmViewer } from './access.types';

/** The admin who previews as a teacher is a colleague to that teacher, never the teacher. */
const isHerself = (v: CrmViewer, id: string | undefined): boolean =>
  v.preview === null && id === v.id;

/** The owner as this viewer may know it: a teacher learns that a colleague holds it, never who. */
export function ownerFor(
  v: CrmViewer,
  owner: CrmInboxPerson | null,
): Pick<CrmInboxState, 'assignee' | 'held'> {
  if (!v.masked) return { assignee: owner };
  const own = isHerself(v, owner?.id);
  return { assignee: own ? owner : null, held: owner !== null && !own };
}

/**
 * The owner a list may be filtered by. A teacher's filter by a colleague is dropped: the count of
 * rows it left would name who holds a chat.
 */
export const askedOwner = (v: CrmViewer, asked: string | undefined): string | null =>
  v.masked && !isHerself(v, asked) ? null : (asked ?? null);
