import { createFileRoute } from '@tanstack/react-router';
import { InboxModeContext, InboxPage, parseInboxSearch } from '@/features/messaging/inbox';
import { TeacherPageGate } from '@/features/teaching/teacher';

export const Route = createFileRoute('/teacher/inbox')({
  validateSearch: parseInboxSearch,
  component: TeacherInboxRoute,
});

function TeacherInboxRoute() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <TeacherPageGate page="chats">
      <InboxModeContext.Provider value="teacher">
        <InboxPage
          search={search}
          onSearch={(next, how) => void navigate({ search: next, ...how })}
        />
      </InboxModeContext.Provider>
    </TeacherPageGate>
  );
}
