import { createFileRoute } from '@tanstack/react-router';
import { requireRole, useClock, useViewerTz } from '@ab/web-kit';
import { StaffClassroomPage } from '@/features/teaching/classroom';
import { joinMeeting, meetingJoinProblem } from '@/features/teaching/meetings';

/** Internal meeting room for any staff login; refusals use meeting wording (meetingJoinProblem). */
export const Route = createFileRoute('/meeting/$id')({
  beforeLoad: ({ context }) => requireRole(context.queryClient, ['admin', 'teacher', 'assistant', 'sales']),
  component: MeetingRoute,
});

function MeetingRoute() {
  const clock = { ...useClock(), tz: useViewerTz() };
  const { id } = Route.useParams();
  return (
    <StaffClassroomPage
      lessonId={id}
      join={joinMeeting}
      problem={(e) => meetingJoinProblem(e, clock, clock.tz)}
    />
  );
}
