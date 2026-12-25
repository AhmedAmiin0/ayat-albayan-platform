import type { ConversationChannel } from '@ab/catalog';
import type { MarketingState, OptOutSource } from '@ab/shared';
import type { AuditEntry } from '@/common/audit/audit.service';

/** One way to reach a person: a channel and its id there (E.164 on WhatsApp). */
export interface OptOutAddress {
  channel: ConversationChannel;
  externalId: string;
}

/**
 * The one question every marketing sender asks: false when ANY address has an open stop, and when
 * the answer cannot be read. Never asked for lessons, reminders, reports, codes or payments.
 */
export interface MarketingAllowed {
  allowed(input: { addresses: readonly OptOutAddress[] }): Promise<boolean>;
}

/** An open stop as it is read back. */
export interface OpenStop {
  channel: string;
  external_id: string;
  source: string;
  created_at: string;
}

/** Who the audit row is about (a contact, a guardian, a message). */
export type OptOutTarget = Pick<AuditEntry, 'entity' | 'entityId'>;

/** A stop or an allow of the WhatsApp phones `ids`. */
export interface OptOutWrite {
  ids: readonly string[];
  source: OptOutSource;
  byId: string | null;
  target: OptOutTarget;
  messageId?: string | null;
  note?: string;
}

/** The audited stop list as the routes and the webhook use it (WhatsApp phones). */
export interface MarketingStops {
  open(ids: readonly string[]): Promise<OpenStop[]>;
  state(ids: readonly string[]): Promise<MarketingState>;
  stop(write: OptOutWrite): Promise<void>;
  allow(write: OptOutWrite): Promise<void>;
}
