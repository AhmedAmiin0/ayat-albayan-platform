import { createContext, useContext } from 'react';
import type { StaffTree as InboxMode } from '@ab/client-core';
import type { InboxSearch } from './search';

// Teacher mode (R-TCH-03, R-MSG-05): the same inbox under /teacher/inbox. The API scopes the
// threads to the teacher's families and strips the lead / money fields; the UI hides the admin's
// panels and actions. Admin is the default, so /admin/inbox needs no provider.

export const InboxModeContext = createContext<InboxMode>('admin');

export const useInboxMode = (): InboxMode => useContext(InboxModeContext);

export function inboxBase(mode: InboxMode) {
  if (mode === 'teacher') return '/teacher/inbox' as const;
  return mode === 'sales' ? ('/sales/inbox' as const) : ('/admin/inbox' as const);
}

/** Only a teacher never sees a family's number; admin and sales do. */
export const showsPhone = (mode: InboxMode): boolean => mode !== 'teacher';

/**
 * Where the inbox state lives: a teacher's open chat is a path, `/teacher/chats/<ref>`, because the
 * ref is the teacher's only key on it (docs/71 Part 2); admin and sales keep `?phone=`.
 */
export function chatLink(mode: InboxMode, search: InboxSearch) {
  const { phone, ...list } = search;
  if (mode !== 'teacher' || !phone) return { to: inboxBase(mode), search };
  return { to: '/teacher/chats/$ref' as const, params: { ref: phone }, search: list };
}
