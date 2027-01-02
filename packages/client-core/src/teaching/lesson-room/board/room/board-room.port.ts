import type { BoardMessage } from '@ab/shared/board';
import type { Drawer } from '../model';

/** One raw packet as a room transport delivers it; `from` comes from LiveKit, never the payload. */
export interface BoardPacket {
  bytes: Uint8Array;
  topic: string | undefined;
  from: Drawer;
}

/** `here` for each participant there on subscribing, then `joined` and `left` as they come. */
export interface BoardPresence {
  t: 'here' | 'joined' | 'left';
  who: Drawer;
}

/** The bytes level a platform adapter wraps (LiveKit native, or a memory room in tests). */
export interface BoardTransport {
  /** On the board topic, to everyone or only to `to`. */
  send(bytes: Uint8Array, to?: string[]): void;
  listen(listener: (packet: BoardPacket) => void): () => void;
  /** The other participants, then their joins and leaves; returns the unsubscribe. */
  presence(listener: (event: BoardPresence) => void): () => void;
}

/** `said` each message this viewer sends, `stop` on disconnect. */
interface BoardSpeaker {
  said: (msg: BoardMessage, to?: string[]) => void;
  /** What this viewer said that `msg`, a copy of another's board, would undo: it goes on top. */
  undoneBy: (msg: BoardMessage) => BoardMessage[];
  stop: () => void;
}

/** Who is told an early change again: those `here` first who have not `left`. */
export interface EarlyBoard extends BoardSpeaker {
  here: (identity: string) => void;
  left: (identity: string) => void;
}

/** The holder's greeting of newcomers, and its own first changes again: `hear` each presence. */
export interface BoardGreeter extends BoardSpeaker {
  hear: (event: BoardPresence) => void;
}
