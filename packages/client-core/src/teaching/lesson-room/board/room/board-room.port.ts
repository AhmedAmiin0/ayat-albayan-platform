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

export interface GreeterPorts {
  me: Drawer;
  /** Whether this seat holds a board worth sending. */
  holds: () => boolean;
  /** Whom to send it unasked; everyone by default. */
  greets?: (who: Drawer) => boolean;
  /** Sends the whole board to one participant. */
  give: (identity: string) => void;
}

/** The holder's greeting of newcomers: `hear` each presence event, `stop` on disconnect. */
export interface BoardGreeter {
  hear: (event: BoardPresence) => void;
  stop: () => void;
}

export interface AskerPorts {
  /** Sends the request; `tries`: how often it was sent before without an answer. */
  ask: (tries: number) => void;
  /** Whether a staff seat other than this one is in the room. */
  hasStaff: () => boolean;
}

/** One connection's question for the board. */
export interface BoardAsker {
  start: () => void;
  hear: (event: BoardPresence) => void;
  /** Someone told a board. */
  answered: (from: Drawer) => void;
  stop: () => void;
}
