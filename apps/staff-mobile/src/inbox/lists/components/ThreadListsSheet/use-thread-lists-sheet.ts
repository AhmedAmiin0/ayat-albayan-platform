import type { ChatList } from '@ab/shared';
import { useState } from 'react';
import { listErrorText } from '@/inbox/lists/lib/list-errors';
import { listsOf, useChatLists, useCreateList } from '@/inbox/lists/lib/use-chat-lists';
import { useListMembership } from '@/inbox/lists/lib/use-list-membership';
import type { ThreadListsSheetProps } from './ThreadListsSheet.types';

type Query = ReturnType<typeof useChatLists>;

function listsState(query: Query, lists: readonly unknown[]) {
  return {
    loading: query.isPending,
    loadFailed: query.isError && !query.data,
    empty: query.isSuccess && lists.length === 0,
  };
}

function useNewList(toggle: ReturnType<typeof useListMembership>) {
  const create = useCreateList();
  const [adding, setAdding] = useState(false);
  const createAndAdd = (name: string) =>
    create.mutate(name, {
      onSuccess: (list) => {
        setAdding(false);
        toggle.mutate({ list: { id: list.id, name: list.name }, member: true });
      },
    });
  return {
    create,
    adding,
    startAdding: () => setAdding(true),
    stopAdding: () => setAdding(false),
    createAndAdd,
    createError: create.isError ? listErrorText(create.error) : null,
  };
}

/** Optimistic save that reverts on refusal; nothing is sent to the family. */
export function useThreadListsSheet({ phone, member, open, onClose }: ThreadListsSheetProps) {
  const query = useChatLists(open);
  const lists = listsOf(query.data);
  const toggle = useListMembership(phone);
  const added = useNewList(toggle);
  const ids = new Set(member.map((l) => l.id));
  return {
    ...listsState(query, lists),
    ...added,
    lists,
    isMember: (list: ChatList) => ids.has(list.id),
    toggleList: (list: ChatList) =>
      toggle.mutate({ list: { id: list.id, name: list.name }, member: !ids.has(list.id) }),
    saveFailed: toggle.isError,
    close: () => {
      added.stopAdding();
      added.create.reset();
      toggle.reset();
      onClose();
    },
  };
}
