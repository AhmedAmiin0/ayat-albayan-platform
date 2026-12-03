import type { ChatList } from '@ab/shared';
import { useState } from 'react';
import { useHolds } from '@ab/mobile-kit';
import { listsOf, useChatLists } from '@/inbox/lists/lib/use-chat-lists';
import { useDropGoneList } from '@/inbox/lists/lib/use-drop-gone-list';
import { isGoneList, listOf } from '@/inbox/lists/lib/active-list';
import type { ChatListChipsProps } from './ChatListChips.types';

/** Only for inbox.lists holders; a vanished active list falls back to all chats. */
export function useRowLists({ lists: wanted = false, value, onChange }: ChatListChipsProps) {
  const allowed = useHolds('inbox.lists') && wanted;
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<ChatList | null>(null);
  const close = () => {
    setCreating(false);
    setEditing(null);
  };
  const query = useChatLists(allowed);
  const lists = allowed ? listsOf(query.data) : [];
  const listId = listOf(value);
  const ids = lists.map((l) => l.id);
  const gone = isGoneList({ listId, allowed, loaded: query.isSuccess, ids });
  useDropGoneList(gone, onChange);
  const sheets = { creating, setCreating, editing, setEditing, close };
  return { allowed, query, lists, listId, gone, ...sheets };
}
