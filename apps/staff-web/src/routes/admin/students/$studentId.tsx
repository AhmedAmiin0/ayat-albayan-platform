import { createFileRoute } from '@tanstack/react-router';
import {
  StudentProfilePage,
  studentTabSearch,
  studentTabSearchOf,
} from '@/features/people/students/profile/StudentProfilePage';

/** /admin/students/$studentId: student profile (R-STU-05); `?tab=` picks the area. */
export const Route = createFileRoute('/admin/students/$studentId')({
  validateSearch: (search: Record<string, unknown>) => studentTabSearch.parse(search),
  component: StudentProfileRoute,
});

function StudentProfileRoute() {
  const { studentId } = Route.useParams();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <StudentProfilePage
      studentId={studentId}
      tab={search.tab ?? 'course'}
      onTab={(tab) => void navigate({ search: studentTabSearchOf(tab), replace: true })}
    />
  );
}
