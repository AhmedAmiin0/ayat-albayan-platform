import type { ReportFormEntry, ReportFormResponse } from '@ab/shared';
import { FormAlert, t } from '@ab/web-kit';
import { ReportApiContext } from '@/features/reporting/reports/report-api';
import { ReportEntryForm } from '@/features/reporting/reports/ReportEntryForm';
import { LessonReports } from '@/features/reporting/reports/group/LessonReports';
import { linkReportApi } from './link-api';

export interface LinkReportEntriesProps {
  token: string;
  form: ReportFormResponse;
  /** The student the link opens on; a link without one opens on the first one missing. */
  openOn?: string | undefined;
  onOpen?: ((studentId: string) => void) | undefined;
}

/** Every student of the link's lesson, saved and sent through the link. */
export function LinkReportEntries({ token, form, openOn, onOpen }: LinkReportEntriesProps) {
  const { entries, lesson } = form;
  if (entries.length === 0) return <FormAlert>{t.common.notFound}</FormAlert>;
  const own = (entry: ReportFormEntry) => (
    <ReportEntryForm
      key={entry.report.id}
      form={form}
      entry={entry}
      role="teacher"
      tz={lesson.teacher.tz}
    />
  );
  return (
    <ReportApiContext value={linkReportApi(token)}>
      <LessonReports
        entries={entries}
        openOn={openOn}
        onOpen={onOpen}
        tz={lesson.teacher.tz}
      >
        {own}
      </LessonReports>
    </ReportApiContext>
  );
}
