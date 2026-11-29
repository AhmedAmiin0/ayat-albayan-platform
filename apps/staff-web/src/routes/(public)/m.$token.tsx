import { createFileRoute } from '@tanstack/react-router';
import { meetingPathOfLink, StaffLinkGate } from '@/features/teaching/classroom';
import { MeetingGuestPage } from '@/features/teaching/meetings';

/** Outside every guard; a signed-in staff member is sent to /meeting/<id> with their role. */
export const Route = createFileRoute('/(public)/m/$token')({ component: MeetingLinkRoute });

function MeetingLinkRoute() {
  const { token } = Route.useParams();
  return (
    <StaffLinkGate linkKey={token} resolve={() => meetingPathOfLink(token)}>
      <MeetingGuestPage token={token} />
    </StaffLinkGate>
  );
}
