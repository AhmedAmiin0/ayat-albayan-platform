import { View } from 'react-native';
import { GroupReport, type GroupReportProps } from '@/teacher/report/group/GroupReport';

/** One student's form stands alone; with two or more, a row of the students leads through them. */
export function LessonReports(props: GroupReportProps) {
  const { entries, children } = props;
  if (entries.length > 1) return <GroupReport {...props} />;
  return entries.map((entry) => (
    <View key={entry.report.id} style={{ gap: 12 }}>
      {children(entry)}
    </View>
  ));
}
