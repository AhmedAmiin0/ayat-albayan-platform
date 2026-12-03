import {
  AFTER_FIELDS,
  DONE_FIELDS,
  type ReportFormEntry,
  type ReportFormResponse,
} from '@ab/shared';
import { useRef } from 'react';
import { t } from '@ab/web-kit';
import { AttachmentsField } from './AttachmentsField';
import { GradesSection } from './GradesSection';
import { IdentitySection } from './IdentitySection';
import { ReportEntryFooter } from './ReportEntryFooter';
import { ReportTextRow } from './ReportTextRow';
import { useReportApi } from '@/features/reporting/reports/report-api';
import { useFocusInvalid } from './use-focus-invalid';
import { useReportEntry } from './use-report-entry';

export interface ReportEntryProps {
  form: ReportFormResponse;
  entry: ReportFormEntry;
  /** Heading per student when the lesson has more than one (group / siblings, R-STU-04). */
  titled: boolean;
  /** The viewer's zone for the saved time and the edit window. */
  tz: string;
}

const H3 = 'font-display text-h3 font-bold';

/** One student's lesson report (R-REP-01/02) in the original form's sections; draft autosave. */
export function ReportEntry({ form, entry, titled, tz }: ReportEntryProps) {
  const s = useReportEntry(entry.report, entry.student.program);
  const { attachments } = useReportApi();
  const { report } = s;
  const { locked } = s.mode;
  const title = t.reports.entryFor.replace('{name}', entry.student.name);
  const article = useRef<HTMLElement>(null);
  useFocusInvalid(article, s.problem);

  return (
    <article ref={article} aria-label={title} className="grid gap-5">
      {titled && <h2 className="font-display text-h3 font-bold">{title}</h2>}
      <IdentitySection lesson={form.lesson} entry={entry} s={s} />
      <section aria-label={t.reports.done} className="grid gap-3">
        <h3 className={H3}>{t.reports.done}</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {DONE_FIELDS.map((k) => (
            <ReportTextRow key={k} field={k} s={s} />
          ))}
        </div>
      </section>
      <GradesSection s={s} />
      <section aria-label={t.reports.notesTitle} className="grid gap-3">
        <h3 className={H3}>{t.reports.notesTitle}</h3>
        {AFTER_FIELDS.map((k) => (
          <ReportTextRow key={k} field={k} s={s} />
        ))}
        {attachments && (
          <AttachmentsField
            reportId={report.id}
            files={report.attachments}
            onChange={s.setAttachments}
            editable={!locked}
          />
        )}
      </section>
      <ReportEntryFooter s={s} block={form.submit_block} tz={tz} />
    </article>
  );
}
