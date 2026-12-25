import type { InboundEvent } from '@/modules/messaging/webhook/webhook.events';
import type { Contact } from '@/modules/messaging/webhook/shared/webhook.repo';

/** One inbound message as the stop check reads it. */
export interface OptOutInput {
  m: InboundEvent;
  leadId: string | null;
  /** Absent: a caller that does not know the sender (nothing is written). */
  sender?: { who: Contact; phone: string } | undefined;
}
