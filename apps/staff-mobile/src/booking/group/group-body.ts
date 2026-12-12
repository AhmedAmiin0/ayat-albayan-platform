import { bookingInvoiceInput } from '@ab/client-core';
import type { FamilyInvoice } from '@ab/schedule';
import type { BookFailure } from '@/booking/shared/booking-errors';
import type { StudentChoice, TrialDraft } from '@/booking/trial/lib/draft';
import { familyInvoiceOf, otherFamilies } from './group';
import type { GroupMember, GroupState, RefusedFamily } from './group.types';

type GroupDraft = Pick<TrialDraft, 'kind' | 'group' | 'familyInvoices'>;

export const groupStateOf = (d: GroupDraft): GroupState => ({
  group: d.group ?? [],
  familyInvoices: d.familyInvoices ?? [],
});

/** A trial is free: only a paid booking takes an invoice from each family. */
const paid = (d: GroupDraft): boolean => d.kind !== 'trial';

/** Other families' children are added: they join the child on file only. */
export const hasOtherFamilies = (d: GroupDraft): boolean => groupStateOf(d).group.length > 0;

export const existingIdOf = (choice: StudentChoice): string | null => choice?.existingId ?? null;

function familyInvoices(d: GroupDraft): FamilyInvoice[] {
  const s = groupStateOf(d);
  return otherFamilies(s.group).flatMap((f) => {
    const invoice = familyInvoiceOf(s, f.phone);
    return invoice ? [{ studentId: f.studentId, invoice: bookingInvoiceInput(invoice) }] : [];
  });
}

/**
 * The child on file first, so `invoice` stays its family's; then the other families' children,
 * with their invoices. Without other families this is exactly the single-student body.
 */
export function groupStudents(d: GroupDraft, existingId: string) {
  const studentIds = [existingId, ...groupStateOf(d).group.map((m) => m.id)];
  const others = paid(d) ? familyInvoices(d) : [];
  return { studentIds, ...(others.length > 0 ? { familyInvoices: others } : {}) };
}

/** Booking the child on file for a paid lesson waits until every other family has an invoice. */
export function familyInvoiceMissing(d: GroupDraft, choice: StudentChoice): boolean {
  const s = groupStateOf(d);
  const missing = otherFamilies(s.group).some((f) => familyInvoiceOf(s, f.phone) === null);
  return existingIdOf(choice) !== null && paid(d) && missing;
}

interface OpenInput {
  /** The sales mirror books her own lead's trial only. */
  sales: boolean;
  choice: StudentChoice;
  failure: BookFailure | null;
}

/** Only a booking of a child on file can hold other families (a new lead student books alone). */
export const groupOpen = ({ sales, choice, failure }: OpenInput): boolean =>
  !sales && (failure?.kind === 'duplicate' || existingIdOf(choice) !== null);

type FamilyFailure = Extract<BookFailure, { kind: 'familyInvoice' }>;

const familyFailure = (f: BookFailure | null): FamilyFailure | null =>
  f?.kind === 'familyInvoice' ? f : null;

/** The API names the family by one of its booked students; any of its children names it here. */
export function refusedFamily(
  failure: BookFailure | null,
  group: readonly GroupMember[],
): RefusedFamily | null {
  const f = familyFailure(failure);
  const phone = group.find((m) => m.id === f?.studentId)?.guardianPhone;
  return f && phone ? { phone, text: f.text } : null;
}
