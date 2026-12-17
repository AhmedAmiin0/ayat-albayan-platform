import type { InvoiceDraft } from '@/booking/shared/contract';

/** A student of another family added to a group lesson. */
export interface GroupMember {
  id: string;
  name: string;
  code: string | null;
  guardianName: string;
  /** The family's WhatsApp number in E.164: it tells families apart and opens their chat. */
  guardianPhone: string;
}

/** A family besides the chat's: it pays for its own children, with its own invoice. */
export interface OtherFamily {
  phone: string;
  guardianName: string;
  /** Its first added student: the API reads the family from one of its booked students. */
  studentId: string;
}

export interface FamilyInvoiceDraft {
  phone: string;
  invoice: InvoiceDraft;
}

/** Another family's file the API refused, by that family's number. */
export interface RefusedFamily {
  phone: string;
  text: string;
}

/** The draft's group part: the added students and the invoices of their families. */
export interface GroupState {
  group: readonly GroupMember[];
  familyInvoices: readonly FamilyInvoiceDraft[];
}
