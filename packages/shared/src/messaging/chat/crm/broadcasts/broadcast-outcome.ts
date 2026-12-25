import { messageStatusSchema } from '@ab/catalog';
import { z } from 'zod';
import { JOB_DROPPED } from '../../../message-actions/whatsapp-send/whatsapp-send';
import {
  broadcastOutcomeSchema,
  peopleStateSchema,
  type BroadcastOutcome,
} from './broadcast-words.schemas';
import type { BroadcastOutcomeInput } from './broadcast-outcome.types';

/** A row that may have gone out though no answer came back: never sent again (rule 12). */
const MAYBE_SENT: ReadonlySet<string | null> = new Set(['uncertain', 'crm_uncertain']);

const BY_STATUS = z.record(messageStatusSchema, broadcastOutcomeSchema).readonly().decode({
  queued: 'queued',
  sent: 'sent',
  sent_manually: 'sent',
  delivered: 'delivered',
  read: 'read',
  failed: 'failed',
});

/** A person not queued reads its own state; a queued one without a row reads queued. */
const BY_STATE = z.record(peopleStateSchema, broadcastOutcomeSchema).readonly().decode({
  waiting: 'waiting',
  queued: 'queued',
  left_out: 'left_out',
  stopped: 'stopped',
});

type Row = NonNullable<BroadcastOutcomeInput['message']>;

const triedAndExpired = (m: Row): boolean => m.error_code === 'expired' && m.attempts > 0;
const uncertain = (m: Row): boolean => MAYBE_SENT.has(m.error_code) || triedAndExpired(m);

function failedOutcome(m: Row): BroadcastOutcome {
  if (m.error_code === JOB_DROPPED) return 'stopped';
  return uncertain(m) ? 'uncertain' : 'failed';
}

/** What a person of the report reads (rule 13), from rows only, never counters. */
export function broadcastOutcomeOf({ state, message }: BroadcastOutcomeInput): BroadcastOutcome {
  if (state !== 'queued' || message === null) return BY_STATE[state];
  return message.status === 'failed' ? failedOutcome(message) : BY_STATUS[message.status];
}

/** A message row a campaign wrote (messages.origin_kind). */
export const isBroadcastRow = (row: { origin_kind?: string | null }): boolean =>
  row.origin_kind === 'broadcast';
