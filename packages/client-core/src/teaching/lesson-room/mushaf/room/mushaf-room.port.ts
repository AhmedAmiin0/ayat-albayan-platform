import type { MushafMessage } from '@ab/shared';
import type { MushafSender } from '../model';

export type MushafListener = (msg: MushafMessage, from: MushafSender) => void;

/**
 * The shared page's data channel. An adapter encodes and decodes with the zod contract, keeps
 * only its topic, drops invalid or oversized packets and never throws; `from` comes from the
 * transport (LiveKit identity and token role), never from the payload.
 */
export interface MushafRoomPort {
  /** To everyone, or only to `to` (a sync answer to one late joiner). */
  send(msg: MushafMessage, to?: string[]): void;
  /** Every valid message from another participant; returns the unsubscribe. */
  subscribe(listener: MushafListener): () => void;
}

/** One raw packet as a room transport delivers it (LiveKit's DataPacketIn has this shape). */
export interface MushafPacket {
  bytes: Uint8Array;
  topic: string | undefined;
  from: MushafSender;
}

/** The bytes level a platform adapter wraps: LiveKit web, LiveKit native, or the memory room. */
export interface MushafTransport {
  send(bytes: Uint8Array, to?: string[]): void;
  listen(listener: (packet: MushafPacket) => void): () => void;
}

/** A simulated room for tests: every member gets a port; packets pass through the codec. */
export interface MemoryMushafRoom {
  join(who: MushafSender): MushafRoomPort;
  /** A raw packet as if `from` had sent it (forged or broken bytes). */
  inject(packet: MushafPacket): void;
  stats(): MemoryRoomStats;
}

export interface MemoryRoomStats {
  /** Packets handed to the transport. */
  packets: number;
  /** The largest packet, in bytes. */
  maxBytes: number;
  /** The largest packet that was not a `sync`, in bytes. */
  maxLiveBytes: number;
}
