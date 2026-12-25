import { createFileRoute } from '@tanstack/react-router';
import { parseStaffFileSearch, StaffFilePage, staffFileSearchOf } from '@/features/people/staff';

/** /admin/staff/:staffId: one person's file (staff.read or staff.papers); `?tab=` picks a part. */
export const Route = createFileRoute('/admin/(people)/staff/$staffId')({
  validateSearch: parseStaffFileSearch,
  component: StaffFileRoute,
});

function StaffFileRoute() {
  const { staffId } = Route.useParams();
  const { tab = 'data' } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <StaffFilePage
      key={staffId}
      id={staffId}
      tab={tab}
      onTab={(next) => void navigate({ search: staffFileSearchOf(next), replace: true })}
      onRemoved={() => navigate({ to: '/admin/staff', replace: true })}
    />
  );
}
