import type { SavedReplyScope } from '@ab/shared';
import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { useSavedReplies } from '@/inbox/saved-replies/hooks/api';
import { emptyLine, filterReplies, loadState } from '@/inbox/saved-replies/lib/reply-text';

export function useSavedRepliesSheet() {
  const replies = useSavedReplies();
  const [tab, setTab] = useState<SavedReplyScope>('shared');
  const [query, setQuery] = useState('');
  const [manage, setManage] = useState(false);
  const all = replies.data ?? [];
  return {
    tab,
    setTab,
    query,
    setQuery,
    manage,
    manageLabel: manage ? t.savedReplies.manageDone : t.savedReplies.manage,
    toggleManage: () => setManage((v) => !v),
    shown: filterReplies(all, { scope: tab, query }),
    mine: filterReplies(all, { scope: 'mine', query: '' }),
    state: loadState(replies),
    empty: emptyLine(query, tab),
    failed: replies.isError,
    pending: replies.isPending,
    retry: () => void replies.refetch(),
  };
}
