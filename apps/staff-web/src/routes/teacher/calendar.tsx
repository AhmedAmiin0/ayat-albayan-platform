import type { SchedulePeriod } from '@ab/schedule';
import { createFileRoute } from '@tanstack/react-router';
import { parseTeacherCalendarSearch, TeacherCalendar } from '@/features/teaching/teacher';

export const Route = createFileRoute('/teacher/calendar')({
  validateSearch: parseTeacherCalendarSearch,
  component: TeacherCalendarPage,
});

function TeacherCalendarPage() {
  const { period } = Route.useSearch();
  const navigate = Route.useNavigate();
  const onPeriod = (next: SchedulePeriod) =>
    void navigate({ search: { period: next }, replace: true });
  return <TeacherCalendar period={period} onPeriod={onPeriod} />;
}
