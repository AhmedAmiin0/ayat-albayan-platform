interface LineInbounds {
  last_chat_inbound_at: string | null;
  last_notifications_inbound_at: string | null;
}

/**
 * A staff reply leaves from the number the family last wrote to (docs/23c decision 6): the chat
 * line written to earlier answers nothing, even while its window is open. The same instant: chat.
 */
export const onLastLine = <T extends LineInbounds>(row: T): T =>
  Date.parse(row.last_notifications_inbound_at ?? '') > Date.parse(row.last_chat_inbound_at ?? '')
    ? { ...row, last_chat_inbound_at: null }
    : row;
