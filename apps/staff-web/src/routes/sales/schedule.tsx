import { createFileRoute } from '@tanstack/react-router';
import { SalesSchedule } from '@/features/sales/sales/schedule/SalesSchedule';
import { salesScheduleSearchSchema } from '@/features/sales/sales/schedule/schedule-search.schemas';

export const Route = createFileRoute('/sales/schedule')({
  validateSearch: (search: Record<string, unknown>) => salesScheduleSearchSchema.parse(search),
  component: SalesScheduleRoute,
});

function SalesScheduleRoute() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return <SalesSchedule search={search} onSearch={(next) => void navigate({ search: next })} />;
}
