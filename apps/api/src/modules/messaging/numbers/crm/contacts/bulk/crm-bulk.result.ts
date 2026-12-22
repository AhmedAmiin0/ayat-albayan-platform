import type { CrmBulkResult, CrmSkipReason } from '@ab/shared';
import type { CrmSeenSplit } from '@/modules/messaging/numbers/crm/contacts/access';

/**
 * The answer of a bulk write: the seen ids the write changed are done; a seen id it left alone
 * is skipped with `unchanged` (already, or no_chat), an unseen one was already not_found.
 */
export function bulkResult(
  split: CrmSeenSplit,
  changed: ReadonlySet<string>,
  unchanged: CrmSkipReason,
): CrmBulkResult {
  const ids = split.seen.map((r) => r.contact_id);
  return {
    done: ids.filter((id) => changed.has(id)),
    skipped: [
      ...split.skipped,
      ...ids.filter((id) => !changed.has(id)).map((id) => ({ id, reason: unchanged })),
    ],
  };
}

/** Seen contacts with no chat row: they cannot be assigned or listed. */
export function withoutChat(split: CrmSeenSplit): CrmSeenSplit {
  const chatless = split.seen.filter((r) => !r.has_chat);
  return {
    seen: split.seen.filter((r) => r.has_chat),
    skipped: [
      ...split.skipped,
      ...chatless.map((r) => ({ id: r.contact_id, reason: 'no_chat' as const })),
    ],
  };
}
