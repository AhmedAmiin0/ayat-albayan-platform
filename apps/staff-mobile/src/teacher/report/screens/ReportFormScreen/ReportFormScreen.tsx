import { t, BackButton, ErrorState, Screen, ScreenHeader } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { LessonReports } from '@/teacher/report/group/LessonReports';
import { EntryForm } from './EntryForm';
import type { ReportFormScreenProps } from './ReportFormScreen.types';
import { useReportFormScreen } from './use-report-form-screen';

/** Same questions, rules and API as the web form (R-REP-01/02, R-MOB-02); offline sends nothing. */
export function ReportFormScreen(props: ReportFormScreenProps) {
  const { data, tz, scroll, student, ...s } = useReportFormScreen(props);
  if (data) {
    const shared = { subtitle: s.subtitle, back: s.back, scroll, tz };
    return (
      <Screen>
        <LessonReports entries={data.entries} openOn={student} {...shared}>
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
  return (
    <Screen>
      <ScreenHeader title={t.reports.formTitle} leading={<BackButton onPress={s.back} />} />
      {s.failed ? (
        <ErrorState onRetry={s.retry} message={s.problem} />
      ) : (
        <Note>{t.common.loading}</Note>
      )}
    </Screen>
  );
}
