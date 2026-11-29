import { createFileRoute } from '@tanstack/react-router';
import { LeadsInbox, parseLeadSearch } from '@/features/sales/leads';

export const Route = createFileRoute('/admin/(people)/leads')({
  validateSearch: parseLeadSearch,
  component: LeadsRoute,
});

function LeadsRoute() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return <LeadsInbox search={search} onSearch={(next) => navigate({ search: next })} />;
}
