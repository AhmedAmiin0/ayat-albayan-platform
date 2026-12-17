import { createFileRoute } from '@tanstack/react-router';
import {
  AdminSessions,
  classroomsTabSearch,
} from '@/features/teaching/classroom/sessions/AdminSessions';

/** `?tab=`: the day lessons (default) or the internal meetings. */
export const Route = createFileRoute('/admin/(ops)/classrooms')({
  validateSearch: (search: Record<string, unknown>) => classroomsTabSearch.parse(search),
  component: AdminClassrooms,
});

function AdminClassrooms() {
  const navigate = Route.useNavigate();
  const { tab } = Route.useSearch();
  return (
    <AdminSessions
      tab={tab ?? 'lessons'}
      onTab={(next) =>
        void navigate({ search: { tab: next === 'lessons' ? undefined : next }, replace: true })
      }
    />
  );
}
