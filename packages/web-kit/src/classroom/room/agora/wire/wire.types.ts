import type { DataSendOptions } from '@ab/web-kit/classroom/room/components/room-types';

/** One packet of a message, read. */
export interface Frame {
  /** Counted by the sender: with its uid, it names the message. */
  id: number;
  part: number;
  parts: number;
  /** The message's payload was deflated. */
  deflated: boolean;
  body: Uint8Array;
}

/** A message before it is split into frames, or once all of them are here. */
export interface WireMessage {
  deflated: boolean;
  body: Uint8Array;
}

/** A message as the room knows it; an empty `to` is everyone. */
export interface WireLetter {
  topic: string;
  to: string[];
  payload: Uint8Array;
}

/** Time and timers, given in so that the pace can be tested. */
export interface WireClock {
  now: () => number;
  /** Runs once after `ms`; returns the cancel. */
  later: (run: () => void, ms: number) => () => void;
}

/** `bulk` is a message too long for one second's budget: it waits behind the live ones. */
export type PaceLane = 'live' | 'bulk';

export interface PaceOptions {
  send: (packet: Uint8Array) => Promise<void>;
  clock: WireClock;
}

export interface PacedQueue {
  /** Resolves once every packet of the message was sent. */
  push: (packets: readonly Uint8Array[], lane: PaceLane) => Promise<void>;
  /** Refuses what waits, and everything after. */
  stop: () => void;
}

export interface WireOptions {
  /** Mine: a message addressed to others stops here. */
  identity: string;
  send: (packet: Uint8Array) => Promise<void>;
  /** The next letter of the same sender waits for it. */
  deliver: (uid: number, letter: WireLetter) => Promise<void> | void;
  clock?: WireClock;
}

export interface Wire {
  send: (payload: Uint8Array, opts: DataSendOptions) => Promise<void>;
  /** A packet from Agora: never throws, whatever the bytes are. */
  receive: (uid: number, packet: Uint8Array) => Promise<void>;
  /** The sender left: its half messages go. */
  forget: (uid: number) => void;
  stop: () => void;
}
