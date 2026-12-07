import { createFileRoute } from '@tanstack/react-router';
import {
  availabilityTabSearchOf,
  TeacherAvailabilityPage,
  teacherAvailabilitySearch,
} from '@/features/teaching/teacher';

/** `?tab=` picks the weekly times or the time off. */
export const Route = createFileRoute('/teacher/availability/')({
  validateSearch: (search: Record<string, unknown>) => teacherAvailabilitySearch.parse(search),
  component: TeacherAvailabilityRoute,
});

function TeacherAvailabilityRoute() {
  const navigate = Route.useNavigate();
  const search = Route.useSearch();
  return (
    <TeacherAvailabilityPage
      tab={search.tab ?? 'weekly'}
      onTab={(tab) => void navigate({ search: availabilityTabSearchOf(tab), replace: true })}
    />
  );
}
