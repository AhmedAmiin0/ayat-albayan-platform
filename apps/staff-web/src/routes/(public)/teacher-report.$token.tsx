import { createFileRoute, redirect } from '@tanstack/react-router';
import {
  linkLessonId,
  reportFormSearch,
  TeacherReportLinkPage,
} from '@/features/reporting/reports';

/** A lesson id opens the signed-in report; an older signed token keeps the no-login form. */
export const Route = createFileRoute('/(public)/teacher-report/$token')({
  validateSearch: reportFormSearch,
  beforeLoad: ({ params, search }) => {
    const lessonId = linkLessonId(params.token);
    const to = '/teacher/report/$lessonId';
    if (lessonId) redirect({ to, params: { lessonId }, search, replace: true, throw: true });
  },
  component: TeacherReportLinkRoute,
});

function TeacherReportLinkRoute() {
  const { token } = Route.useParams();
  const { student } = Route.useSearch();
  const navigate = Route.useNavigate();
  const follow = (open: string) =>
    void navigate({ search: { student: open }, replace: true, resetScroll: false });
  return <TeacherReportLinkPage token={token} openOn={student} onOpen={follow} />;
}
