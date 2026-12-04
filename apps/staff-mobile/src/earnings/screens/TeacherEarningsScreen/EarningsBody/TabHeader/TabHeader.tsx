import { EarningsHeader } from '@/earnings/components/EarningsHeader';
import type { TeacherEarningsState } from '@/earnings/screens/TeacherEarningsScreen/TeacherEarningsScreen.types';

export function TabHeader({ s }: { s: TeacherEarningsState }) {
  return (
    <EarningsHeader
      balance={s.balance.data}
      tab={s.tab}
      onTab={s.setTab}
      filter={s.filter}
      onFilter={s.setFilter}
    />
  );
}
