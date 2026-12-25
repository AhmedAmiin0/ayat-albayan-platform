import type { OriginKind } from './origin.schemas';

/** What an origin's owner says right before its row goes. */
export type BeforeSendVerdict =
  | { kind: 'send' }
  | { kind: 'wait'; until: Date }
  | { kind: 'drop'; reason: string };

/** The row as its owner sees it: ids only. */
export interface BeforeSendRow {
  messageId: string;
  originKind: OriginKind;
  originId: string | null;
}

/** The port an origin's owner (a broadcast, an automation...) implements and registers. */
export interface BeforeSendOwner {
  beforeSend(row: BeforeSendRow): Promise<BeforeSendVerdict>;
}
