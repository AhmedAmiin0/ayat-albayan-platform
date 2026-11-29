import { createFileRoute } from '@tanstack/react-router';
import {
  TeacherDetailPage,
  teacherTabSearch,
  teacherTabSearchOf,
} from '@/features/people/teachers/detail/TeacherDetailPage';

/** /admin/teachers/:teacherId (R-TCH-01, R-TCH-02); `?tab=` picks the area. */
export const Route = createFileRoute('/admin/teachers/$teacherId')({
  validateSearch: (search: Record<string, unknown>) => teacherTabSearch.parse(search),
  component: TeacherRoute,
});

function TeacherRoute() {
  const { teacherId } = Route.useParams();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <TeacherDetailPage
      teacherId={teacherId}
      tab={search.tab ?? 'availability'}
      onTab={(tab) => void navigate({ search: teacherTabSearchOf(tab), replace: true })}
    />
  );
}
