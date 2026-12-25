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

/** The holder's greeting of newcomers: `hear` each presence event, `stop` on disconnect. */
export interface BoardGreeter {
  hear: (event: BoardPresence) => void;
  stop: () => void;
}
