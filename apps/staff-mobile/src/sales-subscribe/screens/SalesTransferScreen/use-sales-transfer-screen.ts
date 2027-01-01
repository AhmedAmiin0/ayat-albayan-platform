import { chatBinding, type SalesFamilyView, type SalesMoneySubscriptionView } from '@ab/shared';
import { useLocalSearchParams } from 'expo-router';
import { t } from '@ab/mobile-kit';
import { backWithin } from '@/core/nav/back-within';
import { inTree, useTreeBase } from '@/core/nav/tree-base';
import { readStateOf } from '@/payments';
import { useSalesFamily } from '@/sales-subscribe/lib/family';
import { restAfter, standing, transferPhase } from './transfer-phase';
import { useOwedPackage } from './use-owed-package';

/** A child not hers (sales.renew_any, docs/16 row 38) gets the transfer only, never cancel. */
const bindingOf = (
  family: SalesFamilyView | undefined,
  at: { sub: SalesMoneySubscriptionView | undefined; phone: string },
): { phone?: string } =>
  family && at.sub
    ? chatBinding(family.students, { studentId: at.sub.student.id, phone: at.phone })
    : {};

const nothingText = (family: SalesFamilyView | undefined) =>
  family?.students.length ? t.salesMoney.nothingDue : t.salesMoney.noOwnStudents;

/** The package a transfer is entered for, and the family it is read from. */
export function useSalesTransferScreen() {
  const params = useLocalSearchParams<{ phone?: string; subscriptionId?: string }>();
  const phone = params.phone ?? '';
  const family = useSalesFamily(phone);
  const { data, dataUpdatedAt, isError, refetch } = family;
  const { open, ...owed } = useOwedPackage({ data, dataUpdatedAt, phone }, params.subscriptionId);
  const { sub, packages, done } = owed;
  const bind = bindingOf(data, { sub, phone });
  const entered = Boolean(owed.entry?.draft);
  const base = useTreeBase();
  return {
    ...owed,
    ...standing(open, { sub, bind }),
    phone,
    bind,
    phase: transferPhase({ data, isError, entered, packages, done }),
    rest: restAfter(open, { booking: done, readAt: dataUpdatedAt }),
    read: readStateOf(family),
    nothing: nothingText(data),
    retry: () => void refetch(),
    back: () => backWithin(inTree(base, '/inbox')),
  };
}
