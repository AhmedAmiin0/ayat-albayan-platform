import { messageStatusSchema } from '@ab/catalog';
import { sendUnconfirmed } from '@ab/shared';
import { z } from 'zod';
import type { Arrival } from '@/modules/finance/stripe/renewals/renewals.types';
import type { SentMessage } from './plan.types';

/** Meta keeps a marketing message back from this person for a while; another kind may pass. */
const HELD_BACK = '131049';
/** A person sends it from their own WhatsApp and says later whether it went. */
const HANDED_OFF = 'handed_off';

/** What a status alone says; null = its time or its error decides. */
const BY_STATUS = z
  .record(messageStatusSchema, z.enum(['arrived', 'pending']).nullable())
  .readonly()
  .decode({
    queued: null,
    sent: 'pending',
    delivered: 'arrived',
    read: 'arrived',
    sent_manually: 'arrived',
    failed: null,
  });

/** Refused by Meta itself, or by Meta behind the CRM, which passes the number on in its text. */
const heldBack = (m: SentMessage): boolean =>
  m.error_code === HELD_BACK ||
  (m.error_code === 'crm_meta_error' && m.error_text?.includes(`(#${HELD_BACK})`) === true);

const mayHaveArrived = (m: SentMessage): boolean =>
  sendUnconfirmed(m.status, m.error_code) || m.error_code === HANDED_OFF;

const isInTime = (m: SentMessage, now: Date): boolean =>
  m.expires_at === null || Date.parse(m.expires_at) > now.getTime();

const isOpen = (m: SentMessage, now: Date): boolean =>
  m.status === 'queued' ? isInTime(m, now) : mayHaveArrived(m);

/** What became of one of our messages; no such message counts as failed. */
export function arrivalOf(m: SentMessage | null, now: Date): Arrival {
  if (!m) return 'failed';
  const unsettled = isOpen(m, now) ? 'pending' : 'failed';
  return BY_STATUS[m.status] ?? (heldBack(m) ? 'held_back' : unsettled);
}
