import { createFileRoute } from '@tanstack/react-router';
import { AssistantHome } from '@/features/teaching/classroom';
import { InternalMeetingButton, InternalMeetingsList } from '@/features/teaching/meetings';

export const Route = createFileRoute('/assistant/')({ component: AssistantPage });

function AssistantPage() {
  return (
    <>
      <AssistantHome />
      <div className="mt-6">
        <InternalMeetingButton />
      </div>
      <InternalMeetingsList />
    </>
  );
}
