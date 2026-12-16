import { Redirect } from 'expo-router';
import { InvalidLinkScreen } from '@ab/mobile-kit';
import { TeacherLinkGate } from '@/core/links/TeacherLinkGate';
import { useTeacherReportLink } from './use-teacher-report-link';

/**
 * app.ayatalbayan.com/teacher-report/<lessonId>: the teacher's report form for that lesson. Older
 * links carry a signed token instead of the id, which only the web page reads.
 */
export function TeacherReportLink() {
  const { url, goHome, lessonId } = useTeacherReportLink();
  if (lessonId === null) return <InvalidLinkScreen url={url} onHome={goHome} />;
  return (
    <TeacherLinkGate url={url}>
      <Redirect href={`/teacher/today/report/${lessonId}`} />
    </TeacherLinkGate>
  );
}
