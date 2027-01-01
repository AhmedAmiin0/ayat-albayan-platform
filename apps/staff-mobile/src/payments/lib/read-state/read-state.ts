import { z } from 'zod';
import { isOffline } from '@/core/lib/money/payment-errors';
import {
  fetchStatusSchema,
  type ReadState,
  readStateSchema,
  type Waits,
  waitsSchema,
} from './read-state.schemas';
import type { LastRead } from './read-state.types';

// A paused read waits for the network, so it is no read on its way.
const running = z
  .record(fetchStatusSchema, readStateSchema.nullable())
  .readonly()
  .decode({ fetching: 'reading', paused: 'offline', idle: null });

const failure = (error: Error): ReadState => (isOffline(error) ? 'offline' : 'failed');

export const readStateOf = ({ error, fetchStatus }: LastRead): ReadState =>
  running[fetchStatus] ?? (error ? failure(error) : 'current');

const waits = z
  .record(readStateSchema, waitsSchema)
  .readonly()
  .decode({
    current: { unread: false, reading: false },
    reading: { unread: false, reading: true },
    failed: { unread: true, reading: false },
    offline: { unread: true, reading: false },
  });

/**
 * What a payment waits for. `known`: it was sent before and has an id, which the server books once
 * whatever the figures say; only a new payment needs them.
 */
export const waitsFor = (read: ReadState, known: boolean): Waits => waits[known ? 'current' : read];
