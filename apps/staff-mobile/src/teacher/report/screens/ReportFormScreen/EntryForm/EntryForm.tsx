import { ReportEntryCard } from '@/teacher/report/components/ReportEntryCard';
import { ReportEntryCardV2 } from '@/teacher/report/v2';
import type { EntryFormProps } from './EntryForm.types';

/** The report's own form: the new one (form_version 2), else the Google Form's (v1, unchanged). */
export function EntryForm(p: EntryFormProps) {
  return p.entry.report.form_version === 2 ? (
    <ReportEntryCardV2 form={p.form} entry={p.entry} tz={p.tz} />
  ) : (
    <ReportEntryCard {...p} />
  );
}
