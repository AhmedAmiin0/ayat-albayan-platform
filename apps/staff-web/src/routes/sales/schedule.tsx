import { createFileRoute } from '@tanstack/react-router';
import { SalesSchedule, parseSalesScheduleSearch } from '@/features/sales/sales';

export const Route = createFileRoute('/sales/schedule')({
  validateSearch: parseSalesScheduleSearch,
  component: SalesScheduleRoute,
});

function SalesScheduleRoute() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return <SalesSchedule search={search} onSearch={(next) => void navigate({ search: next })} />;
}
