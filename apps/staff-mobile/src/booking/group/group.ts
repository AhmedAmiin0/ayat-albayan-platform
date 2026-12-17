import { normalizePhone } from '@ab/core';
import { FAMILY_INVOICES_MAX } from '@ab/schedule';
import type { StudentListItem } from '@ab/shared';
import type { InvoiceDraft } from '@/booking/shared/contract';
import type { GroupMember, GroupState, OtherFamily } from './group.types';

// R-PAY-03: a group lesson may hold children of several families; each family pays its own way.

/** E.164 when it parses: one family's number can be stored or typed in several forms. */
export function familyPhone(phone: string): string {
  const p = normalizePhone(phone);
  return p.ok ? p.e164 : phone;
}

export const memberOf = (row: StudentListItem): GroupMember => ({
  id: row.id,
  name: row.name,
  code: row.code,
  guardianName: row.guardian_name,
  guardianPhone: familyPhone(row.guardian_phone),
});

/** One per guardian number, in the order added, each named by its first student. */
export function otherFamilies(members: readonly GroupMember[]): OtherFamily[] {
  const firsts = members.filter(
    (m, i) => members.findIndex((o) => o.guardianPhone === m.guardianPhone) === i,
  );
  return firsts.map((m) => ({
    phone: m.guardianPhone,
    guardianName: m.guardianName,
    studentId: m.id,
  }));
}

interface AddContext {
  /** The chat's family: its children are siblings, not another family. */
  chatPhone: string;
  members: readonly GroupMember[];
}

/** Another family's child not added yet, within the API's cap on other families. */
export function canAdd(row: StudentListItem, ctx: AddContext): boolean {
  const phone = familyPhone(row.guardian_phone);
  const families = otherFamilies(ctx.members);
  const room = families.length < FAMILY_INVOICES_MAX || families.some((f) => f.phone === phone);
  const added = ctx.members.some((m) => m.id === row.id);
  return phone !== familyPhone(ctx.chatPhone) && !added && room;
}

export const addMember = (s: GroupState, member: GroupMember): GroupState => ({
  ...s,
  group: [...s.group, member],
});

/** A family left with no child in the lesson takes its invoice with it. */
export function removeMember(s: GroupState, id: string): GroupState {
  const group = s.group.filter((m) => m.id !== id);
  const phones = new Set(group.map((m) => m.guardianPhone));
  return { group, familyInvoices: s.familyInvoices.filter((f) => phones.has(f.phone)) };
}

export const familyInvoiceOf = (s: GroupState, phone: string): InvoiceDraft | null =>
  s.familyInvoices.find((f) => f.phone === phone)?.invoice ?? null;

/**
 * Null clears the family's invoice. An upload can end after its family left the lesson: a family
 * with no child in the group keeps no invoice.
 */
export function setFamilyInvoice(
  s: GroupState,
  phone: string,
  invoice: InvoiceDraft | null,
): GroupState {
  const rest = s.familyInvoices.filter((f) => f.phone !== phone);
  const inLesson = s.group.some((m) => m.guardianPhone === phone);
  const kept = invoice && inLesson ? [{ phone, invoice }] : [];
  return { ...s, familyInvoices: [...rest, ...kept] };
}
