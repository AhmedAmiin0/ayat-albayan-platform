import { z } from 'zod';

export const INBOX_RESULT_TABS = ['chats', 'messages'] as const;
export const inboxResultTabSchema = z.enum(INBOX_RESULT_TABS);
export type InboxResultTab = z.infer<typeof inboxResultTabSchema>;

/** `?tab=` of a search: anything but a known tab is dropped (docs/66 UX-R2-53). */
export const inboxResultTabSearch = z.object({
  tab: inboxResultTabSchema.optional().catch(undefined),
});
