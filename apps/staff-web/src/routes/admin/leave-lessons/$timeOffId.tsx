import { createFileRoute } from '@tanstack/react-router';
import { LeaveLessonsPage } from '@/features/teaching/schedule';

/** /admin/leave-lessons/:timeOffId: a decision for each lesson of one leave. */
export const Route = createFileRoute('/admin/leave-lessons/$timeOffId')({
  component: LeaveLessonsRoute,
});

function LeaveLessonsRoute() {
  const { timeOffId } = Route.useParams();
  return <LeaveLessonsPage timeOffId={timeOffId} />;
}
