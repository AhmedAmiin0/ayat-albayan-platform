import { t, Button } from '@ab/mobile-kit';
import type { StudentLinksProps } from './StudentLinks.types';
import { useStudentLinks } from './use-student-links';

/** The student's reports and attendance log. */
export function StudentLinks({ studentId }: StudentLinksProps) {
  const { openReports, openLog } = useStudentLinks(studentId);
  return (
    <>
      <Button variant="secondary" label={t.mobileAdmin.reports.button} onPress={openReports} />
      <Button variant="secondary" label={t.sales.student.log.open} onPress={openLog} />
    </>
  );
}
