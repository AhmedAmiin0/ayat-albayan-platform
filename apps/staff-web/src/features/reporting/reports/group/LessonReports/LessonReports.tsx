import { GroupReport, type GroupReportProps } from '@/features/reporting/reports/group/GroupReport';

/** One student's form stands alone; with two or more, a row of the students leads through them. */
export function LessonReports(props: GroupReportProps) {
  const { entries, children } = props;
  if (entries.length > 1) return <GroupReport {...props} />;
  return <div className="grid gap-10">{entries.map(children)}</div>;
}
