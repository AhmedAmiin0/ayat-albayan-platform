import type { ReportWordMark } from '@ab/shared';
import type { WordMarkInput } from '@ab/shared/mushaf';

/** One ayah's kept marks, as the report form shows them. */
export interface AyahMarks {
  surah: number;
  ayah: number;
  marks: ReportWordMark[];
}

/** Which mark to drop from what the report sends. */
export type MarkRef = WordMarkInput;
