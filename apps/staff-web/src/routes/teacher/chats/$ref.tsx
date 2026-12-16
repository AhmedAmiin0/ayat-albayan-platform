import { createFileRoute } from '@tanstack/react-router';
import { parseInboxSearch, TeacherInboxPage } from '@/features/messaging/inbox';

/** One teacher chat by its thread ref (docs/71 Part 2); the list's filters stay in the search. */
export const Route = createFileRoute('/teacher/chats/$ref')({
  validateSearch: parseInboxSearch,
  component: TeacherChatRoute,
});

function TeacherChatRoute() {
  const search = Route.useSearch();
  const { ref } = Route.useParams();
  return <TeacherInboxPage search={search} chatRef={ref} />;
}
