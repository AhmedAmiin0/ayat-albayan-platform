import { createFileRoute } from '@tanstack/react-router';
import { currentMonth } from '@/features/finance/payouts/api';
import {
  PayoutsPage,
  payoutsTabSearch,
  payoutsTabSearchOf,
} from '@/features/finance/payouts/list/PayoutsPage';
import { parseMonthSearch } from '@/features/finance/subscriptions/search';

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
