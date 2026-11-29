import { createFileRoute } from '@tanstack/react-router';
import { ExpensesPage } from '@/features/finance/expenses';
import { currentMonth } from '@/features/finance/payouts';
import { parseMonthSearch } from '@/features/finance/subscriptions';

/** /admin/expenses — ads / content / tools spend per month (R-RPT-02). */
export const Route = createFileRoute('/admin/(finance)/expenses')({
  validateSearch: parseMonthSearch,
  component: ExpensesRoute,
});

function ExpensesRoute() {
  const { month = currentMonth() } = Route.useSearch();
  const navigate = Route.useNavigate();
  return <ExpensesPage month={month} onMonth={(m) => void navigate({ search: { month: m } })} />;
}
