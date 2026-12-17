import { useQuery } from '@tanstack/react-query';
import { ListSkeleton, FormAlert, ApiError, t, useViewerTz } from '@ab/web-kit';
import { PendingReports } from '@/features/reporting/reports';
import { teacherMeQuery, TrialChatNote } from '@/features/teaching/teacher';
import { AttendanceLog } from '@/features/teaching/teacher-board';
import { teacherStudentHeadQuery } from './api';
import { CourseLine } from './CourseLine';
import { FileHead } from './FileHead';
import { LessonPanel } from './LessonPanel';
import { UpcomingLessons } from './UpcomingLessons';

/** Not hers (404) or not a teacher (403): the page is not hers to open. */
const notHers = (e: unknown): boolean =>
  e instanceof ApiError && (e.status === 403 || e.status === 404);

export interface TeacherStudentFileProps {
  studentId: string;
}

/**
 * No tabs (docs/47, docs/49): the lesson part first (next lesson, actions, materials, chat,
 * docs/72 Part 7 item 7), then the course, the reports due and the lessons.
 */
export function TeacherStudentFile({ studentId }: TeacherStudentFileProps) {
  const head = useQuery(teacherStudentHeadQuery(studentId));
  const me = useQuery(teacherMeQuery);
  const viewer = useViewerTz();
  const tz = me.data?.tz ?? viewer;
  if (head.isError) {
    return <FormAlert>{notHers(head.error) ? t.common.forbidden : t.common.error}</FormAlert>;
  }
  if (!head.data || me.isPending) return <ListSkeleton />;
  const data = head.data;
  return (
    <>
      <FileHead head={data} />
      <TrialChatNote status={data.status} />
      <LessonPanel studentId={studentId} tz={tz} />
      <CourseLine course={data.course} tz={tz} />
      <PendingReports tz={tz} studentId={studentId} />
      <UpcomingLessons rows={data.upcoming} studentId={studentId} tz={tz} />
      <AttendanceLog studentId={studentId} tz={tz} />
    </>
  );
}
