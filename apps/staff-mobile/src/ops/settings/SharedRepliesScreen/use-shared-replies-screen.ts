import { useState } from 'react';
import { useMoveReply, useSavedReplies } from '@/inbox';
import type { ReplyEditing } from './SharedRepliesScreen.types';

export function useSharedRepliesScreen() {
  const replies = useSavedReplies();
  const move = useMoveReply();
  const [editing, setEditing] = useState<ReplyEditing | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const shared = (replies.data ?? []).filter((r) => r.scope === 'shared');
  return { replies, move, editing, setEditing, deleting, setDeleting, shared };
}
