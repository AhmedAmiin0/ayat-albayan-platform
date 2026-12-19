import { createFileRoute } from '@tanstack/react-router';
import { requireRole } from '@ab/web-kit';
import { StaffClassroomPage } from '@/features/teaching/classroom/join/StaffClassroomPage';

/** /classroom/:lessonId: the online room for admin, sales, the lesson teacher and the assigned assistant. */
export const Route = createFileRoute('/classroom/$lessonId')({
  // A signed-out teacher who opened the reminder's link lands back in the room after sign-in.
  beforeLoad: ({ context, location }) =>
    requireRole(
      context.queryClient,
      ['admin', 'teacher', 'assistant', 'sales'],
      `${location.pathname}${location.searchStr}`,
    ),
  component: ClassroomRoute,
});

function ClassroomRoute() {
  const { lessonId } = Route.useParams();
  return <StaffClassroomPage lessonId={lessonId} />;
}
