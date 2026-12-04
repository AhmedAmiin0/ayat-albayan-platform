import { t, ErrorState } from '@ab/mobile-kit';
import { PaymentsList, SessionsList } from '@/earnings/components/EarningsList';
import type { TeacherEarningsState } from '@/earnings/screens/TeacherEarningsScreen/TeacherEarningsScreen.types';
import { TabHeader } from './TabHeader';

/** The sessions or payments tab; a retry when the balance never loaded. */
export function EarningsBody({ s }: { s: TeacherEarningsState }) {
  if (s.failed) {
    return (
      <ErrorState onRetry={() => void s.balance.refetch()} message={t.earnings.mobile.loadFailed} />
    );
  }
  if (s.tab === 'payments') return <PaymentsList scope={s.scope} header={<TabHeader s={s} />} />;
  return (
    <SessionsList
      scope={s.scope}
      header={<TabHeader s={s} />}
      filter={s.filter}
      selected={s.selected}
      onToggle={s.toggle}
    />
  );
}
