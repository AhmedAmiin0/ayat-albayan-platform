import { createFileRoute } from '@tanstack/react-router';
import { parseInboxSearch, TeacherInboxPage } from '@/features/messaging/inbox';

export const Route = createFileRoute('/teacher/inbox')({
  validateSearch: parseInboxSearch,
  component: TeacherInboxRoute,
});

function TeacherInboxRoute() {
  const search = Route.useSearch();
  return <TeacherInboxPage search={search} />;
}
