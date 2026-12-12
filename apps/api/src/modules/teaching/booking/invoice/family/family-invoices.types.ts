import type { InvoiceInput } from '@ab/schedule';
import type { BookingRequest } from '@ab/shared';
import type { InvoiceRow } from '@/modules/teaching/booking/core/booking.mapper';
import type { Resolved } from '@/modules/teaching/booking/core/booking.parties';

/**
 * Another family's invoice to save: the booked student the body names it by (its errors carry
 * it), its guardian, its own chats and the file.
 */
export interface FamilyInvoiceJob {
  studentId: string;
  guardianId: string;
  phones: string[];
  invoice: InvoiceInput;
}

/** The invoices row of another family, ready but for the rule and the actor. */
export interface FamilyInvoiceRow {
  kind: InvoiceRow['kind'];
  storage_path: string;
  mime: string;
  size_bytes: number;
  source: 'upload' | 'whatsapp';
  message_id: string | null;
  client_request_id: string;
  guardian_id: string;
}

export interface InvoicePlanInput {
  req: BookingRequest;
  /** `members` in the body's order: the first one's family pays through `invoice`. */
  who: Pick<Resolved, 'booked' | 'members'>;
  /** The lead path's lead: its own chat may send `invoice` too. */
  lead: { phone_e164?: string } | null;
  /** false when the caller waived the invoice: no family is then missing. */
  required: boolean;
}

/** `phones`: the first family's chats only, for `invoice`; `families`: every other family's. */
export interface InvoicePlan {
  phones: string[];
  families: FamilyInvoiceJob[];
}

export interface FamilyFiles {
  families: readonly FamilyInvoiceJob[];
  maxBytes: number;
}

export interface StoreAt {
  ruleId: string;
  actorId: string;
}

/** A replay's rule, with the students that booking holds (not the retried body's). */
export interface ReplayAt extends StoreAt {
  studentIds: readonly string[];
}
