import { Screen } from '@ab/mobile-kit';
import { LessonReports } from '@/teacher/report/group/LessonReports';
import { EntryForm } from './EntryForm';
import { FormPending } from './FormPending';
import type { ReportFormScreenProps } from './ReportFormScreen.types';
import { useReportFormScreen } from './use-report-form-screen';

/** Same questions, rules and API as the web form (R-REP-01/02, R-MOB-02); offline sends nothing. */
export function ReportFormScreen(props: ReportFormScreenProps) {
  const { data, tz, scroll, student, ...s } = useReportFormScreen(props);
  if (!data) {
    return <FormPending failed={s.failed} problem={s.problem} back={s.back} retry={s.retry} />;
  }
  return (
    <Screen>
      <LessonReports
        entries={data.entries}
        openOn={student}
        subtitle={s.subtitle}
        back={s.back}
        scroll={scroll}
        tz={tz}
      >
        {(entry) => (
          // Seeded once per server version: one sent elsewhere reseeds the card.
          <EntryForm
            key={`${entry.report.id}:${entry.report.version}`}
            form={data}
            entry={entry}
            tz={tz}
            scroll={scroll}
          />
        )}
      </LessonReports>
    </Screen>
  );
}
