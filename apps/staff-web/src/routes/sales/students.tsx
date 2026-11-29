import { createFileRoute } from '@tanstack/react-router';
import { SalesStudents, parseStudentsSearch } from '@/features/sales/sales';

/** ?student=<id> opens that student's chat (from a chat notification). */
export const Route = createFileRoute('/sales/students')({
  validateSearch: parseStudentsSearch,
  component: SalesStudentsRoute,
});

function SalesStudentsRoute() {
  const { view = 'all', student } = Route.useSearch();
  const navigate = Route.useNavigate();
  const onView = (next: typeof view) =>
    void navigate({ search: next === 'mine' ? { view: next } : {} });
  // A chat notification (?student=): closing the chat clears it from the URL.
  const chat = student ? { studentId: student, onClose: () => onView(view) } : undefined;
  return <SalesStudents view={view} onView={onView} chat={chat} />;
}
