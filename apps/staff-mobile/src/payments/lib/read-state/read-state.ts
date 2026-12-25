import { isOffline } from '@/core/lib/money/payment-errors';
import type { LastRead, ReadState, Waits } from './read-state.types';

// A paused read waits for the network, so it is no read on its way.
const RUNNING: Record<LastRead['fetchStatus'], ReadState | undefined> = {
  fetching: 'reading',
  paused: 'offline',
  idle: undefined,
};

const failure = (error: Error): ReadState => (isOffline(error) ? 'offline' : 'failed');

export const readStateOf = ({ error, fetchStatus }: LastRead): ReadState =>
  RUNNING[fetchStatus] ?? (error ? failure(error) : 'current');

const WAITS: Record<ReadState, Waits> = {
  current: { unread: false, reading: false },
  reading: { unread: false, reading: true },
  failed: { unread: true, reading: false },
  offline: { unread: true, reading: false },
};

/**
 * What a payment waits for. `known`: it was sent before and has an id, which the server books once
 * whatever the figures say; only a new payment needs them.
 */
export const waitsFor = (read: ReadState, known: boolean): Waits => WAITS[known ? 'current' : read];
