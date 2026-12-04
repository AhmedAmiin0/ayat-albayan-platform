import { View } from 'react-native';
import { StudentPackageLine } from '@/calendar/details/StudentPackageLine';
import type { DetailsStudentRowProps } from './DetailsStudentRow.types';
import { ReportLink } from './ReportLink';
import { StudentChips } from './StudentChips';
import { StudentLine } from './StudentLine';
import { useDetailsStudentRow } from './use-details-student-row';

/** No phone or guardian contact here. */
export function DetailsStudentRow(props: DetailsStudentRowProps) {
  const { go, admin, href, unpaid, report, toReport } = useDetailsStudentRow(props);
  return (
    <View style={{ gap: 4 }}>
      <StudentLine student={props.student} href={href} go={go} />
      <StudentChips unpaid={unpaid} report={report} />
      {admin ? <StudentPackageLine studentId={props.student.id} /> : null}
      {toReport ? <ReportLink name={props.student.name} onPress={() => go(toReport)} /> : null}
    </View>
  );
}
