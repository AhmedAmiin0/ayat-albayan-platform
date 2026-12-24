import { createFileRoute } from '@tanstack/react-router';
import { StaffFilePage } from '@/features/people/staff';

/** /admin/staff/:staffId: one person's file (staff.read or staff.papers). */
export const Route = createFileRoute('/admin/(people)/staff/$staffId')({
  component: StaffFileRoute,
});

function StaffFileRoute() {
  const { staffId } = Route.useParams();
  return <StaffFilePage id={staffId} />;
}
