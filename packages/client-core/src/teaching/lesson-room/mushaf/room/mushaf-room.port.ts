import type { MushafMessage } from '@ab/shared/mushaf';
import type { MushafSender } from '../model';

/** What arrives on one topic of the room's data channel: a message and who sent it. */
export type ChannelListener<M> = (msg: M, from: MushafSender) => void;

export type MushafListener = ChannelListener<MushafMessage>;

/**
 * Who is in the room: `here` for each participant already there when this viewer subscribes,
 * then `joined` and `left` as they come and go (LiveKit ParticipantConnected / Disconnected).
 */
export interface MushafPresence {
  t: 'here' | 'joined' | 'left';
  who: MushafSender;
}

export type PresenceListener = (event: MushafPresence) => void;

/**
 * One shared page's data channel (the mushaf, a book). An adapter encodes and decodes with the
 * zod contract, keeps only its topic, drops invalid or oversized packets and never throws;
 * `from` comes from the transport (LiveKit identity and token role), never from the payload.
 */
export interface ChannelPort<M> {
  /** To everyone, or only to `to` (a sync answer to one late joiner). */
  send(msg: M, to?: string[]): void;
  /** Every valid message from another participant; returns the unsubscribe. */
  subscribe(listener: ChannelListener<M>): () => void;
  /** The other participants, then their joins and leaves; returns the unsubscribe. */
  presence(listener: PresenceListener): () => void;
}

export type MushafRoomPort = ChannelPort<MushafMessage>;

/** One topic's messages as bytes and back; null for anything malformed or over its budget. */
export interface ChannelCodec<M> {
  topic: string;
  encode: (msg: M) => Uint8Array | null;
  decode: (bytes: Uint8Array) => M | null;
}

/** What the channel needs of a shared page's store. */
export interface ChannelStore<M> {
  readonly me: MushafSender;
  receive(msg: M, from: MushafSender): void;
  /** Someone left the room: their pointer goes. */
  forget(identity: string): void;
  onSend(listener: (msg: M) => void): () => void;
  whenReady(run: () => void): () => void;
}

/** A shared page on its channel: the store, its port, and the whole page as `sync` chunks. */
export interface ChannelLink<M extends { t: string }> {
  store: ChannelStore<M>;
  port: ChannelPort<M>;
  snapshot: () => M[];
  /** The topic's `sync-request`. */
  request: M;
  /** A leader's live message for a page this viewer does not have open: it asks for the page. */
  lacks: (msg: M, from: MushafSender) => boolean;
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
  presence(listener: PresenceListener): () => void;
}

/** How a member joins the memory room. */
export interface MemoryJoin<M> {
  /** What this member sends is lost without an error for this long after joining. */
  lostForMs?: number;
  /** The port over the member's bytes (a platform adapter); the codec's own port by default. */
  over?: (transport: MushafTransport) => ChannelPort<M>;
}

/** A simulated room for tests: every member gets a port; packets pass through the codec. */
export interface MemoryRoom<M> {
  join(who: MushafSender, options?: MemoryJoin<M>): ChannelPort<M>;
  /** A raw packet as if `from` had sent it (forged or broken bytes). */
  inject(packet: MushafPacket): void;
  /** The participant disconnects: nothing reaches them any more and the others hear `left`. */
  leave(identity: string): void;
  stats(): MemoryRoomStats;
  /** Every packet handed to the transport, decoded, in order. */
  sent(): MemorySent<M>[];
}

export type MemoryMushafRoom = MemoryRoom<MushafMessage>;

export interface MemorySent<M = MushafMessage> {
  from: string;
  to?: string[];
  msg: M | null;
}

export interface MemoryRoomStats {
  /** Packets handed to the transport. */
  packets: number;
  /** The largest packet, in bytes. */
  maxBytes: number;
  /** The largest packet that was not a `sync`, in bytes. */
  maxLiveBytes: number;
}
