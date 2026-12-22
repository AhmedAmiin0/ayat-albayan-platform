import type { AWAITING_REPLY } from '@ab/shared';
import type { WaLine } from '@ab/catalog';
import type { SendFrom } from '@/modules/messaging/inbox/threads/thread-quotes';
import type { ThreadWindow } from './send-number';

/** Where a staff send leaves from; AWAITING_REPLY: held behind the reopen template. */
export interface SendFromLine {
  line?: WaLine;
  number_id?: string;
  error_code?: typeof AWAITING_REPLY;
}

export interface LineAt {
  now: Date;
  /** v_thread_numbers of the thread's phone, read in module mode only. */
  windows: () => Promise<readonly ThreadWindow[]>;
  /** The message a reaction or a correction is about: it leaves from that message's number. */
  about?: SendFrom | undefined;
}

/** teacher_chat_number_id (docs/71 Part 2): an enabled wa_numbers row on a messaging line. */
export interface ChatNumber {
  id: string;
  purpose: WaLine;
}
