import type { LeadSource } from '@ab/catalog';
import type { LeadRow } from './leads.repo';

export interface InboundContact {
  /** Raw WhatsApp / typed phone; normalised to E.164 (rule 7). */
  phone: string;
  /** WhatsApp profile name; only fills an empty lead name, and only when it has letters. */
  name?: string | null;
  /** Used for a new lead only; an existing lead keeps its source. */
  source?: LeadSource;
  /** Message time (UTC); defaults to now. */
  at?: Date;
}

/** An inbound contact once read: a trimmed name or none, and the message time. */
export interface Contact {
  name: string | null;
  at: Date;
}

export interface NewLead {
  phone: string;
  source: InboundContact['source'];
  contact: Contact;
}

export interface LeadAction {
  id: string;
  actorId: string | null;
}

/** A GET /leads row before its answer schema reads it: the stored lead and its follower's name. */
export interface LeadListRow extends LeadRow {
  assigned_to_name: string | null;
}
