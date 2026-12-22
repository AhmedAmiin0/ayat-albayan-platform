import { invalidateKeys } from '@ab/client-core';
import type { CrmBulkResult } from '@ab/shared';
import { useQueryClient } from '@tanstack/react-query';
import { listsKey, threadsKey } from '@/inbox/lists/lib/use-chat-lists';
import { contactWrites } from '@/inbox/leads/crm/contacts/contacts-api';
import { useContactsWrite } from '@/inbox/leads/crm/contacts/use-contacts-write';

/** Each bulk write; a chat list's new members repaint the inbox's lists and their counts too. */
export function useBulkWrites(landed: (answer: CrmBulkResult) => void) {
  const client = useQueryClient();
  const listed = (answer: CrmBulkResult) => {
    landed(answer);
    void invalidateKeys(client, [listsKey, threadsKey]);
  };
  return {
    tag: useContactsWrite(contactWrites.bulkTag, landed),
    untag: useContactsWrite(contactWrites.bulkUntag, landed),
    assign: useContactsWrite(contactWrites.bulkAssign, landed),
    list: useContactsWrite(contactWrites.bulkList, listed),
    merge: useContactsWrite(contactWrites.merge, landed),
  };
}
