import { useLocalSearchParams } from 'expo-router';
import { backWithin } from '@/core/nav/back-within';
import { useState } from 'react';
import { usePermissions, t, BackButton, FilterPills, Screen, ScreenHeader } from '@ab/mobile-kit';
import { useStudentName } from '@/ops/reports/use-student-name';
import { StudentInvoicesList } from '@/student-file/money/StudentInvoicesList';
import { StudentPaymentsList } from '@/student-file/money/StudentPaymentsList';
import { moneyTabs } from '@/student-file/money/money-tabs';

const M = t.mobileStudentFile.money;

/** Each section shows only with its permission (payments.read / invoices.read); read-only. */
export function StudentMoneyScreen() {
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const can = usePermissions();
  const name = useStudentName(id, true);
  const [tab, setTab] = useState<'payments' | 'invoices'>('payments');
  const labels = { payments: M.tabPayments, invoices: M.tabInvoices };
  const { tabs, shownFor } = moneyTabs(can, labels);
  const shown = shownFor(tab);
  const back = () => backWithin(`/students/${id}`);
  return (
    <Screen>
      <ScreenHeader title={M.title} subtitle={name} leading={<BackButton onPress={back} />} />
      {tabs.length > 1 ? (
        <FilterPills
          items={tabs}
          value={shown ?? 'payments'}
          onChange={setTab}
          accessibilityLabel={M.tabsLabel}
        />
      ) : null}
      {shown === 'payments' ? <StudentPaymentsList studentId={id} /> : null}
      {shown === 'invoices' ? <StudentInvoicesList studentId={id} /> : null}
    </Screen>
  );
}
