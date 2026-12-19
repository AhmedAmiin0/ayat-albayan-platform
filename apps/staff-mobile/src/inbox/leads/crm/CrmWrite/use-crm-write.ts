import type { CrmWriteMode } from '@ab/client-core';
import { t, type ComposerTab } from '@ab/mobile-kit';
import { useState } from 'react';
import type { CrmChat } from '@/inbox/leads/crm/crm.types';
import { useCrmChat } from '@/inbox/leads/crm/use-crm-chat';
import type { CrmWriteProps } from './CrmWrite.types';

/** The reply and internal-note tabs over the box. */
function writeTabs(mode: CrmWriteMode, setMode: (next: CrmWriteMode) => void): ComposerTab[] {
  const tab = (key: CrmWriteMode, label: string): ComposerTab => ({
    key,
    label,
    selected: mode === key,
    onSelect: () => setMode(key),
  });
  return [tab('reply', t.inbox.reply.action), tab('note', t.crm.inbox.notes.label)];
}

/** Only a chat opened from the gated list: a preview is read only; notes need inbox.notes. */
function writeRights(chat: CrmChat) {
  const gated = chat.id !== null;
  const readOnly = gated && chat.as !== undefined;
  return { readOnly, notes: gated && !readOnly && chat.viewer.can('inbox.notes') };
}

/**
 * A chat opened from the gated list: an internal-note tab beside the reply for who holds
 * inbox.notes; a preview writes nothing at all. Any other chat keeps today's composer untouched.
 */
export function useCrmWrite({ thread }: Pick<CrmWriteProps, 'thread'>) {
  const chat = useCrmChat(thread);
  const [mode, setMode] = useState<CrmWriteMode>('reply');
  const { readOnly, notes } = writeRights(chat);
  const tabs = notes ? writeTabs(mode, setMode) : undefined;
  return { readOnly, noting: notes && mode === 'note', tabs, id: chat.id ?? '' };
}
