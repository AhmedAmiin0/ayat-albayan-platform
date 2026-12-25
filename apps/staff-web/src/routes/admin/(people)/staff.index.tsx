import { createFileRoute } from '@tanstack/react-router';
import { parseStaffSearch, StaffPage } from '@/features/people/staff';

/** /admin/staff: the search, the filters and the pages walked live in the URL. */
export const Route = createFileRoute('/admin/(people)/staff/')({
  validateSearch: parseStaffSearch,
  component: StaffRoute,
});

function StaffRoute() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <StaffPage
      search={search}
      onSearch={(next) => void navigate({ search: next })}
      onOpen={(staffId) => void navigate({ to: '/admin/staff/$staffId', params: { staffId } })}
    />
  );
}
