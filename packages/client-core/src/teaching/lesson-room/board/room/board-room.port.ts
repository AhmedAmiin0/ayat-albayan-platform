import type { Drawer } from '../model';

/** One raw packet as a room transport delivers it; `from` comes from LiveKit, never the payload. */
export interface BoardPacket {
  bytes: Uint8Array;
  topic: string | undefined;
  from: Drawer;
}

/** The bytes level a platform adapter wraps (LiveKit native, or a memory room in tests). */
export interface BoardTransport {
  /** On the board topic, to everyone or only to `to`. */
  send(bytes: Uint8Array, to?: string[]): void;
  listen(listener: (packet: BoardPacket) => void): () => void;
}
