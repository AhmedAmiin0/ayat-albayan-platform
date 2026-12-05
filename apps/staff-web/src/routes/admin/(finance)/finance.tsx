import { createFileRoute } from '@tanstack/react-router';
import {
  FinanceSummaryPage,
  financeSearch,
  financeTabSearchOf,
} from '@/features/finance/finance/FinanceSummaryPage';
import { riyadhToday } from '@/features/reporting/dashboard';

/** A year's revenue minus teacher cost minus expenses by month, converted; `?year=` and `?tab=`. */
export const Route = createFileRoute('/admin/(finance)/finance')({
  validateSearch: (s: Record<string, unknown>) => financeSearch.parse(s),
  component: FinanceRoute,
});

function FinanceRoute() {
  const { year = riyadhToday().slice(0, 4), tab } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <FinanceSummaryPage
      year={year}
      onYear={(y) => void navigate({ search: (prev) => ({ ...prev, year: y }) })}
      tab={tab ?? 'month'}
      onTab={(next) =>
        void navigate({ search: (prev) => ({ ...prev, ...financeTabSearchOf(next) }) })
      }
    />
  );
}
