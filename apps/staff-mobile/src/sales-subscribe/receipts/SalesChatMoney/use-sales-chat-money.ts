import type { ThreadView } from '@ab/shared';
import { router } from 'expo-router';
import { useHolds, t } from '@ab/mobile-kit';
import { inTree, useTreeBase } from '@/core/nav/tree-base';
import { openPackages, useSalesFamily } from '@/core/lib/money/sales-family';
import { subscribeParams } from './subscribe-params';

const familyPhone = (thread: ThreadView | null) => (thread?.guardian_id ? thread.phone_e164 : '');

export function useSalesChatMoney(thread: ThreadView | null) {
  const allowed = useHolds('self.sales_money');
  const base = useTreeBase();
  const phone = familyPhone(thread);
  const family = useSalesFamily(phone, allowed);
  const data = phone === '' ? undefined : family.data;
  const students = data?.students ?? [];
  const params = subscribeParams(phone, students, thread?.guardian_tz);
  return {
    shown: students.length > 0,
    owed: openPackages(data).length > 0,
    label: students.some((s) => s.renew_due) ? t.students.renew : t.salesMoney.newSubscription,
    subscribe: () => router.push(inTree(base, { pathname: '/inbox/sales-subscribe', params })),
    transfer: () =>
      router.push(inTree(base, { pathname: '/inbox/sales-transfer', params: { phone } })),
  };
}
