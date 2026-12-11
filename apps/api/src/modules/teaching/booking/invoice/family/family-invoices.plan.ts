import { bookingKindOf, type FamilyInvoice, type InvoiceInput } from '@ab/schedule';
import { HttpStatus } from '@nestjs/common';
import { httpError } from '@/common/http/errors';
import type { FamilyMember } from '@/modules/teaching/booking/core/types';
import type { FamilyInvoiceJob, InvoicePlan, InvoicePlanInput } from './family-invoices.types';

const bad = (code: string, details: object = {}) =>
  httpError(HttpStatus.BAD_REQUEST, code, details);
type Named = Omit<FamilyInvoiceJob, 'phones'>;

/** The family an entry names: one of the booked students, never one of the first family. */
function familyOf(entry: FamilyInvoice, members: readonly FamilyMember[], first?: string): Named {
  const guardianId = members.find((m) => m.studentId === entry.studentId)?.guardianId;
  if (guardianId === undefined || guardianId === first) throw bad('invoice_family');
  return { studentId: entry.studentId, guardianId, invoice: entry.invoice };
}

const phonesOf = (members: readonly FamilyMember[], guardianId: string): string[] => [
  ...new Set(members.filter((m) => m.guardianId === guardianId).map((m) => m.phone)),
];
const hasRepeats = (values: readonly string[]): boolean => new Set(values).size < values.length;
const uploadPaths = (files: readonly (InvoiceInput | undefined)[]): string[] =>
  files.flatMap((f) => (f?.source === 'upload' ? [f.path] : []));
type MaybeFile = InvoiceInput | undefined;
/** The first entry whose upload is a file an earlier one (or `invoice`) already gave. */
const repeatedFile = (first: MaybeFile, named: readonly Named[]): Named | undefined =>
  named.find((n, i) => {
    const earlier = uploadPaths([first, ...named.slice(0, i).map((e) => e.invoice)]);
    return uploadPaths([n.invoice]).some((p) => earlier.includes(p));
  });
const chatsOf = ({ who, lead }: InvoicePlanInput): string[] => [
  ...new Set([
    ...who.booked.map((s) => s.guardian.phone_e164),
    ...[lead].flatMap((l) => l?.phone_e164 ?? []),
  ]),
];

function otherFamilies(input: InvoicePlanInput, first?: string): FamilyInvoiceJob[] {
  const { members } = input.who;
  const named = (input.req.familyInvoices ?? []).map((e) => familyOf(e, members, first));
  if (hasRepeats(named.map((n) => n.guardianId))) throw bad('invoice_family_twice');
  const others = new Set(members.map((m) => m.guardianId).filter((g) => g !== first));
  if (input.required && named.length < others.size) throw bad('invoice_family_missing');
  // storage_path is unique: one uploaded file cannot be two families' receipts.
  const repeated = repeatedFile(input.req.invoice, named);
  if (repeated) throw bad('invoice_path', { studentId: repeated.studentId });
  return named.map((n) => ({ ...n, phones: phonesOf(members, n.guardianId) }));
}

/**
 * A group lesson may hold several families, and each pays for its own children (R-PAY-03): the
 * first family's chats for `invoice`, and every other family's invoice from its own chat only
 * (R-NFR-02). Checked before the plan, so a bad body books nothing. A trial takes no invoice.
 */
export function invoicePlan(input: InvoicePlanInput): InvoicePlan {
  const { members } = input.who;
  const first = members[0]?.guardianId;
  const others = new Set(members.filter((m) => m.guardianId !== first).map((m) => m.phone));
  const phones = chatsOf(input).filter((p) => !others.has(p));
  const trial = bookingKindOf(input.req) === 'trial';
  return { phones, families: trial ? [] : otherFamilies(input, first) };
}
