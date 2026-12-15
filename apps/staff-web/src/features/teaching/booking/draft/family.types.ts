import type { StudentListItemView, StudentLabel as PickedStudent } from '@ab/shared';
import type { InvoiceDraft } from './draft.invoice';

/** A picked student of another family, with the guardian the student search showed. */
export interface GuestPick {
  id: string;
  guardianName: string;
  /** The family's WhatsApp number (E.164): it tells families apart and lists their chat media. */
  guardianPhone: string;
}

/** A student search row the admin adds to the lesson. */
export type GuestRow = Pick<
  StudentListItemView,
  'id' | 'name' | 'code' | 'guardian_name' | 'guardian_phone'
>;

/** A family of a group lesson besides the first: it pays for its own children (R-PAY-03). */
export interface OtherFamily {
  phone: string;
  name: string;
  /** Its first picked student: the booking body names the family by them. */
  studentId: string;
  invoice: InvoiceDraft | null;
}

/** A picked student of another family, with that family's guardian. */
export interface OtherPick {
  student: PickedStudent;
  guest: GuestPick;
}
