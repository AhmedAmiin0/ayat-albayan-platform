import type { LineInbounds } from '@/modules/messaging/whatsapp';

const OTHER_LINE: Readonly<Record<string, Partial<LineInbounds>>> = {
  chat: { last_notifications_inbound_at: null },
  notifications: { last_chat_inbound_at: null },
};

/** Only `line`'s own window; a message without a line (one-line history) leaves both. */
export const onlyLine = <T extends LineInbounds>(row: T, line: string | null | undefined): T => ({
  ...row,
  ...OTHER_LINE[line ?? ''],
});
