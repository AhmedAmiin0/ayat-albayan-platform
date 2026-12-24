import type { CrmBulkResult } from '@ab/shared';
import { useQueryClient } from '@tanstack/react-query';
import { contactWrites, useCrmWrite } from '@/features/messaging/contacts/api';
import { chatListsQuery } from '@/features/messaging/inbox';
import type { PickAction } from './bulk-action.schemas';
import { NOBODY } from './bulk-bar.helpers';

type Run = (ids: string[], value: string) => Promise<CrmBulkResult>;

/** One runner per picking action; adding to a list also refreshes today's list counts. */
export function useBulkWrites() {
  const client = useQueryClient();
  const tag = useCrmWrite(contactWrites.bulkTag);
  const untag = useCrmWrite(contactWrites.bulkUntag);
  const assign = useCrmWrite(contactWrites.bulkAssign);
  const list = useCrmWrite(contactWrites.bulkList);
  const merge = useCrmWrite(contactWrites.merge);
  const runs: Readonly<Record<PickAction, Run>> = {
    addTag: (ids, tag_id) => tag.mutateAsync({ ids, tag_id }),
    removeTag: (ids, tag_id) => untag.mutateAsync({ ids, tag_id }),
    assign: (ids, value) =>
      assign.mutateAsync({ ids, profile_id: value === NOBODY ? null : value }),
    list: async (ids, list_id) => {
      const result = await list.mutateAsync({ ids, list_id });
      await client.invalidateQueries({ queryKey: chatListsQuery.queryKey });
      return result;
    },
  };
  const busy = [tag, untag, assign, list, merge].some((m) => m.isPending);
  return { runs, merge: merge.mutateAsync, busy };
}
