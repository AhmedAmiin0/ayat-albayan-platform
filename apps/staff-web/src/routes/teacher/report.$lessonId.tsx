import { createFileRoute } from '@tanstack/react-router';
import { reportFormSearch } from '@/features/reporting/reports';
import { ReportFormPage } from '@/features/reporting/reports/ReportFormPage';

export const Route = createFileRoute('/teacher/report/$lessonId')({
  validateSearch: reportFormSearch,
  component: TeacherReportRoute,
});

function TeacherReportRoute() {
  const { lessonId } = Route.useParams();
  const { student } = Route.useSearch();
  const navigate = Route.useNavigate();
  const follow = (open: string) =>
    void navigate({ search: { student: open }, replace: true, resetScroll: false });
  return (
    <ReportFormPage lessonId={lessonId} role="teacher" openOn={student} onOpen={follow} />
  );
}
