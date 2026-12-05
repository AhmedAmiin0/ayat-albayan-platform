import type { SlotPackage } from '@/modules/reporting/report-pdf/render/pdf-model';

/** What the report PDF's file name is made of: the student and the number the PDF prints. */
export interface ReportFileNameInput {
  student: { name: string; code: string };
  startsAt: Date;
  /** The zone of the lesson's local date when there is no number. */
  tz: string;
  /** The lesson's rule package is 'trial'. */
  trial: boolean;
  packageN: number | null;
  packages: readonly SlotPackage[];
  /** The PDF's number without a package slot (sequenceNo); absent where it is not read. */
  lessonNo?: number | null;
}

/** The lesson and student pair of a report. */
export interface LessonStudent {
  lesson_id: string;
  student_id: string;
}
