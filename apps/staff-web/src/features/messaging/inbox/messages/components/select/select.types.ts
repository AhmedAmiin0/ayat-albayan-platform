import type { MessageView } from '@ab/shared';

export interface SelectNotice {
  text: string;
  tone: 'info' | 'error';
}

export interface Selection {
  /** Picking messages: the bar takes the reply box's place and the bubbles show marks. */
  on: boolean;
  /** Picked messages by id, in pick order. */
  picked: ReadonlyMap<string, MessageView>;
  start: (m: MessageView) => void;
  toggle: (m: MessageView) => void;
  /** Leaves the mode; a notice (copied, forwarded, a failure) shows as a toast. */
  finish: (notice?: SelectNotice) => void;
}
