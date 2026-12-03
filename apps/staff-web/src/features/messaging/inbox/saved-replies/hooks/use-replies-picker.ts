import type { SavedReply, SavedReplyScope } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { savedRepliesQuery } from '@/features/messaging/inbox/saved-replies/lib/api';
import {
  dismissMark,
  openState,
  shownReplies,
  slashOf,
} from '@/features/messaging/inbox/saved-replies/lib/picker-state';
import { usePickerKeys, type PickerKeys } from './use-picker-keys';

export interface RepliesPicker {
  open: boolean;
  /** Opened by «/» in the box (the text after it is the search) or the button (own search box). */
  bySlash: boolean;
  tab: SavedReplyScope;
  setTab: (tab: SavedReplyScope) => void;
  search: string;
  /** What the list is searched by: the box's text after «/», else the panel's own search. */
  query: string;
  setSearch: (search: string) => void;
  manage: boolean;
  setManage: (manage: boolean) => void;
  /** After «/» both tabs' matches (as WhatsApp), else this tab's; in served order. */
  list: SavedReply[];
  loading: boolean;
  failed: boolean;
  /** Loads the list again after a failure. */
  retry: () => void;
  keys: PickerKeys;
  /** Fill the composer with this tab's row `index` (a click, or Enter on the highlighted one). */
  pick: (index: number) => void;
  toggle: () => void;
  close: () => void;
  /** A press outside the composer: closes without pulling the focus back into the box. */
  dismiss: () => void;
}

export interface PickerInput {
  /** The composer's text: «/» at its start or after a newline opens the list. */
  text: string;
  /** Inside the 24 h window only; outside it nothing opens. */
  enabled: boolean;
  onPick: (reply: SavedReply) => void;
  /** The caller returns focus to the message box. */
  onClose?: () => void;
}

/** A deleted «/» forgets its dismissal: the next «/» opens the list again. */
function useSlashOpen({ text, enabled }: PickerInput, manual: boolean) {
  const [dismissedAt, setDismissedAt] = useState<number | null>(null);
  const slash = slashOf(text, enabled);
  if (slash === null && dismissedAt !== null) setDismissedAt(null);
  return { slash, setDismissedAt, ...openState({ slash, text, enabled, manual, dismissedAt }) };
}

/** Each new search starts on its best (first) match, as WhatsApp. */
function useFirstMatch(query: string, keys: PickerKeys): void {
  const [seen, setSeen] = useState(query);
  if (seen === query) return;
  setSeen(query);
  keys.setActive(0);
}

/** Esc on a slash trigger keeps it closed until a new slash starts; loads on first open. */
export function useRepliesPicker(input: PickerInput): RepliesPicker {
  const { text, onPick, onClose } = input;
  const [manual, setManual] = useState(false);
  const [tab, setTab] = useState<SavedReplyScope>('shared');
  const [search, setSearch] = useState('');
  const [manage, setManage] = useState(false);
  const { slash, open, bySlash, setDismissedAt } = useSlashOpen(input, manual);
  const replies = useQuery({ ...savedRepliesQuery, enabled: open });
  const { list, query } = shownReplies(replies.data ?? [], { bySlash, slash, tab, search });
  const dismiss = () => {
    setManual(false);
    setManage(false);
    setSearch('');
    setDismissedAt(dismissMark(slash, text));
  };
  const close = () => {
    dismiss();
    onClose?.();
  };
  const pick = (index: number) => {
    const reply = list[index];
    if (!reply) return;
    close();
    setDismissedAt(null);
    onPick(reply);
  };
  const keys = usePickerKeys({ count: list.length, onPick: pick, onClose: close });
  useFirstMatch(query, keys);
  return {
    ...{ open, bySlash, tab, search, setSearch, manage, list, keys, close, dismiss, pick, query },
    // Managing applies to her own replies, so it switches to them.
    setManage: (next) => {
      setManage(next);
      if (next) setTab('mine');
    },
    setTab: (next) => {
      setTab(next);
      // The shared list is managed in settings, so there is nothing to manage here.
      if (next === 'shared') setManage(false);
      keys.setActive(0);
    },
    loading: replies.isPending && open,
    failed: replies.isError,
    retry: () => void replies.refetch(),
    toggle: () => (open ? close() : setManual(true)),
  };
}
