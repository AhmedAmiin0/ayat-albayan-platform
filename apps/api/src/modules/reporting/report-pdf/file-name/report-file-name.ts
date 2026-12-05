import { packageSlot } from '@/modules/reporting/report-pdf/render/pdf-model';
import { localDate } from '@/modules/reporting/report-pdf/render/pdf-text';
import type { ReportFileNameInput } from './report-file-name.types';

const NAME_MAX = 60;
const UNSAFE = /[/\\:*?"<>|\p{Cc}]/gu;

/** The student name as a file name part; the code when nothing is left of it. */
export function safeStudentName(name: string, code: string): string {
  const clean = name.replace(/\s+/g, ' ').replace(UNSAFE, '').replace(/ +/g, ' ').trim();
  return Array.from(clean).slice(0, NAME_MAX).join('').trim() || code;
}

/** The number the PDF prints for the lesson: its place in a package, else its fallback. */
const printedNo = (input: ReportFileNameInput): number | null | undefined =>
  packageSlot(input.packageN, input.packages)?.position ?? input.lessonNo;

/** lesson-{N}-{student}.pdf; a trial is lesson-trial, no number the lesson's local date. */
export function reportFileName(input: ReportFileNameInput): string {
  const label =
    (input.trial ? 'trial' : undefined) ??
    printedNo(input)?.toString() ??
    localDate(input.startsAt, input.tz);
  return `lesson-${label}-${safeStudentName(input.student.name, input.student.code)}.pdf`;
}
