import type { Grade } from '@ab/catalog';
import type { ReportJuzPart } from '@ab/shared';

export interface JuzPartProps {
  /** Unique radio group name. */
  name: string;
  part: ReportJuzPart;
  onGrade: (grade: Grade) => void;
  onRemove: () => void;
}
