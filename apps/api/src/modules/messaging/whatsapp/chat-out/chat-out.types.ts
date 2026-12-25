import type { ChatRefusal, QueueChatInput } from './chat-out.schemas';

/** Queued (or queued before under the same dedup key: already), or refused by name. */
export type QueueChatResult =
  | { ok: true; messageId: string; already: boolean }
  | { ok: false; refusal: ChatRefusal };

/** The one door for a message a job writes (docs/77 §8): the token QUEUE_CHAT_MESSAGE. */
export interface QueueChatMessage {
  queue(input: QueueChatInput): Promise<QueueChatResult>;
}
