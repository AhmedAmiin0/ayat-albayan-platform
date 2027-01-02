import { GroupReport, type GroupReportProps } from '@/teacher/report/group/GroupReport';

/** The forms of one lesson: what was sent or opened in them belongs to that lesson alone. */
export function LessonReports(props: GroupReportProps) {
  return <GroupReport key={props.entries[0]?.report.lesson_id} {...props} />;
}
