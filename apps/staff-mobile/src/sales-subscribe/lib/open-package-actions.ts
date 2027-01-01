import type { SalesMoneySubscriptionView } from '@ab/shared';
import type { CancelUnpaid } from '@/subscribe';
import { salesKeys } from '@/core/lib/keys';
import { cancelSalesPackage } from '@/sales-subscribe/hooks/use-sales-subscribe';
import { router } from 'expo-router';
import { inTree, type TreeBase } from '@/core/nav/tree-base';
import type { StartDraft } from './start-date';

/** The unpaid package in the way is hers to cancel; the family's list is read again after. */
export const salesCancelUnpaid = (phone: string, onDone: () => void): CancelUnpaid => ({
  cancel: cancelSalesPackage,
  stale: [salesKeys.family(phone)],
  onDone,
});

/** «Start from»: that day on the chips, no used lessons carried along. */
export const startFrom =
  (setStart: (update: (draft: StartDraft) => StartDraft) => void) => (day: string) =>
    setStart((d) => ({ ...d, day, alreadyStarted: false, usedBefore: 0 }));

/** The identical open package (409): its transfer, as after a save. */
export const openTransferOf = (base: TreeBase, phone: string) => (subscriptionId: string) =>
  router.push(
    inTree(base, { pathname: '/inbox/sales-transfer', params: { phone, subscriptionId } }),
  );

/** A new package: its weekly days next, then the transfer; a child not hers too. */
export const openCourseOf =
  (base: TreeBase, phone: string) =>
  ({ id, student }: SalesMoneySubscriptionView) =>
    router.replace(
      inTree(base, {
        pathname: '/inbox/sales-course',
        params: { studentId: student.id, phone, subscriptionId: id },
      }),
    );
