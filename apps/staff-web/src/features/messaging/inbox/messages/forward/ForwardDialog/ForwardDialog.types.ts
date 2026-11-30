import type { ForwardResponse, MessageView, ThreadView } from '@ab/shared';
import type { ForwardListState } from '@/features/messaging/inbox/messages/forward/forward-list-state';

export interface ForwardDialogProps {
  message: MessageView;
  /** The chat it is in: not offered as a target. */
  from: string;
  onClose: () => void;
  /** The per-chat answer and the names the picker showed (for the toast). */
  onDone: (res: ForwardResponse, names: ReadonlyMap<string, string | null>) => void;
}

export type Picked = ReadonlyMap<string, string | null>;

export interface ForwardDialogState {
  q: string;
  setQ: (q: string) => void;
  picked: Picked;
  full: boolean;
  threads: ThreadView[];
  state: ForwardListState;
  counter: string;
  /** Said once the pick is full. */
  maxText: string;
  toggle: (th: ThreadView) => void;
  submit: () => void;
  send: { isPending: boolean; isError: boolean };
}
