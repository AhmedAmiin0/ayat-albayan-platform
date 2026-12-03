import type { MessageView, ThreadView } from '@ab/shared';

export type Log = Record<string, MessageView[]>;
export interface Chats {
  rows: ThreadView[];
  log: Log;
  record: (phone: string, row: MessageView) => MessageView;
}
