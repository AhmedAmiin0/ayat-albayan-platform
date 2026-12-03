import type { ChatListRef } from '@ab/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { threadKey, type ThreadCache } from '@/inbox/thread/hooks/thread-cache';
import { chatLists, listsKey, threadsKey } from './use-chat-lists';

interface MemberChange {
  list: ChatListRef;
  /** true: add the chat to the list (PUT); false: take it out (DELETE). Both idempotent. */
  member: boolean;
}

function listsAfter(lists: readonly ChatListRef[], change: MemberChange): ChatListRef[] {
  const others = lists.filter((l) => l.id !== change.list.id);
  return change.member ? [...others, change.list] : others;
}

/** The thread detail with the chat's `lists` (on the newest page) changed as the toggle asks. */
export function withMembership(
  data: ThreadCache | undefined,
  change: MemberChange,
): ThreadCache | undefined {
  const [first, ...rest] = data?.pages ?? [];
  if (!data || !first) return data;
  const lists = listsAfter(first.lists ?? [], change);
  return { ...data, pages: [{ ...first, lists }, ...rest] };
}

/** The toggle that puts one failed change back (the rollback of useListMembership). */
export const undoChange = (change: MemberChange): MemberChange => ({
  ...change,
  member: !change.member,
});

/**
 * Adds or removes this chat (by its phone) from a list, optimistically: the checkmark moves at
 * once and goes back if the API refuses (the caller shows saveError). Then the chat list (filtered
 * by a list), the thread detail and the counts refetch.
 */
export function useListMembership(phone: string) {
  const client = useQueryClient();
  const queryKey = threadKey(phone);
  return useMutation({
    mutationFn: ({ list, member }: MemberChange) =>
      member
        ? chatLists.addThread({ id: list.id, phone })
        : chatLists.dropThread({ id: list.id, phone }),
    onMutate: async (change) => {
      await client.cancelQueries({ queryKey });
      client.setQueryData<ThreadCache>(queryKey, (old) => withMembership(old, change));
    },
    // Undo only this toggle: a snapshot would also undo later toggles or messages cached since.
    onError: (_error, change) =>
      client.setQueryData<ThreadCache>(queryKey, (old) => withMembership(old, undoChange(change))),
    onSettled: () => {
      void client.invalidateQueries({ queryKey: threadsKey });
      void client.invalidateQueries({ queryKey: listsKey });
    },
  });
}
