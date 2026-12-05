import { createFileRoute } from '@tanstack/react-router';
import {
  currentMonth,
  PayoutsPage,
  payoutsTabSearch,
  payoutsTabSearchOf,
} from '@/features/finance/payouts';
import { parseMonthSearch } from '@/features/finance/subscriptions';

/** /admin/payouts — teacher payouts by month and dues to date (R-PAY-02, R-TCH-04). */
export const Route = createFileRoute('/admin/(finance)/payouts')({
  validateSearch: (s: Record<string, unknown>) => ({
    ...parseMonthSearch(s),
    ...payoutsTabSearch.parse(s),
  }),
  component: PayoutsRoute,
});

function PayoutsRoute() {
  const { month = currentMonth(), tab } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <PayoutsPage
      month={month}
      onMonth={(m) => void navigate({ search: (prev) => ({ ...prev, month: m }) })}
      tab={tab ?? 'month'}
      onTab={(next) =>
        void navigate({ search: (prev) => ({ ...prev, ...payoutsTabSearchOf(next) }) })
      }
    />
  );
}
