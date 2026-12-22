/** A chat's newest inbound per messaging line (thread_summaries: the calls number never counts). */
export interface LineInbounds {
  last_chat_inbound_at: string | null;
  last_notifications_inbound_at: string | null;
}
