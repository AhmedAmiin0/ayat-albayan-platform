import type { SalesFamilyView } from '@ab/shared';
import type { Href } from 'expo-router';

// Transfer while a package is owed, else renew when due; it holds no money logic; pure.

interface MoneyTarget {
  studentId: string;
  /** The guardian's E.164 phone: the family the transfer / subscribe screens read. */
  phone: string;
  /** A pending row's own package: picked first when it is the owed one. */
  subscriptionId?: string;
}

export interface MoneyAction {
  kind: 'transfer' | 'renew';
  href: Href;
}

export function pickMoneyAction(
  family: SalesFamilyView | undefined,
  target: MoneyTarget,
): MoneyAction | null {
  const { studentId, phone, subscriptionId } = target;
  const student = family?.students.find((s) => s.id === studentId);
  if (!student || phone === '') return null;
  const owed = owedPackage(student, subscriptionId);
  if (owed) return transferTo(phone, owed.id);
  return student.renew_due ? renewFor(phone, studentId) : null;
}

type FamilyStudent = SalesFamilyView['students'][number];

/** The pending row's own package when it is owed, else the first owed one. */
const owedPackage = (student: FamilyStudent, subscriptionId: string | undefined) =>
  student.open.find((o) => o.id === subscriptionId) ?? student.open[0];

const transferTo = (phone: string, subscriptionId: string): MoneyAction => ({
  kind: 'transfer',
  href: { pathname: '/inbox/sales-transfer', params: { phone, subscriptionId } },
});

const renewFor = (phone: string, studentId: string): MoneyAction => ({
  kind: 'renew',
  href: { pathname: '/inbox/sales-subscribe', params: { phone, studentId, renew: '1' } },
});
