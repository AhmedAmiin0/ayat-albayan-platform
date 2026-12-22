import { crmInboxStateQuery, type SnoozePreset } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Platform } from 'react-native';
import { useLater } from '@/core/lib/later';
import { crmCalls } from '@/inbox/leads/crm/crm-api';
import { useCrmChat } from '@/inbox/leads/crm/use-crm-chat';
import { useCrmPresence } from '@/inbox/leads/crm/use-crm-presence';
import { useCrmWrites } from '@/inbox/leads/crm/use-crm-writes';
import type { BarItem, CrmChatBarProps, CrmMay, CrmSheet } from './CrmChatBar.types';
import type { BarAction } from './crm-chat-bar.schemas';
import { ACTION_WORDS, barOf, primaryOf, sheetActionsOf } from './crm-chat-bar.helpers';

/** iOS presents one sheet at a time: the next one opens once the actions sheet has slid away. */
const AFTER_SHEET_MS = Platform.OS === 'ios' ? 350 : 0;

type Writes = ReturnType<typeof useCrmWrites>;
interface Sheets {
  setSheet: (sheet: CrmSheet | null) => void;
  swap: (sheet: CrmSheet) => void;
}

/** Each write as the bar runs it: assign and snooze open their sheet in place of the actions. */
function itemsOf(may: CrmMay | undefined, writes: Writes, { setSheet, swap }: Sheets) {
  const after = (write: () => void) => () => {
    setSheet(null);
    write();
  };
  const run: Record<BarAction, () => void> = {
    claim: writes.claim,
    assign: () => swap('assign'),
    snooze: () => swap('snooze'),
    close: after(writes.close),
    reopen: after(writes.reopen),
  };
  const item = (key: BarAction): BarItem => ({ key, label: ACTION_WORDS[key], run: run[key] });
  const primary = may === undefined ? null : primaryOf(may);
  return {
    primary: primary === null ? null : item(primary),
    items: may === undefined ? [] : sheetActionsOf(may).map(item),
  };
}

/** The gated side of a chat opened from the gated list: its state, its writes and its sheets. */
export function useCrmChatBar({ thread }: CrmChatBarProps) {
  const chat = useCrmChat(thread);
  const ask = { id: chat.id ?? '', as: chat.as };
  const query = useQuery({ ...crmInboxStateQuery(crmCalls, ask), enabled: chat.id !== null });
  useCrmPresence({ id: chat.id, preview: chat.as !== undefined });
  const writes = useCrmWrites(ask.id);
  const [sheet, setSheet] = useState<CrmSheet | null>(null);
  const later = useLater(AFTER_SHEET_MS);
  const swap = (next: CrmSheet) => {
    setSheet(null);
    later(() => setSheet(next));
  };
  const view = barOf(chat.id === null ? undefined : query.data, chat);
  return {
    view,
    id: ask.id,
    as: chat.as,
    writes,
    sheet,
    ...itemsOf(view?.actions, writes, { setSheet, swap }),
    show: (next: CrmSheet) => setSheet(next),
    hide: () => setSheet(null),
    pickAssignee: (profile: string | null) => {
      setSheet(null);
      writes.assign(profile);
    },
    pickSnooze: (preset: SnoozePreset) => {
      setSheet(null);
      writes.snooze(preset);
    },
  };
}
