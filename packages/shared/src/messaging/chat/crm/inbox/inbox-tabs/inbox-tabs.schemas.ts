import { z } from 'zod';

/** The inbox's filters over a viewer's visible chats (docs/77-crm-inbox-plan, ownership rules). */
export const INBOX_TABS = ['all', 'unassigned', 'mine', 'students'] as const;
export const inboxTabSchema = z.enum(INBOX_TABS);
export type InboxTab = z.infer<typeof inboxTabSchema>;
