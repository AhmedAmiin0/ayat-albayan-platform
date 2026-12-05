import type { Grade } from '@ab/catalog';
import { withJuzPart, type ReportContent } from '@ab/shared';

/** A new grade for the juz part at `index`, read from the content the change applies to. */
export const gradeJuzAt =
  (index: number, grade: Grade) =>
  (c: ReportContent): ReportContent => {
    const part = c.juzParts[index];
    return part ? withJuzPart(c, { index, part: { ...part, grade } }) : c;
  };

/** Removes the juz part at `index`. */
export const dropJuzAt =
  (index: number) =>
  (c: ReportContent): ReportContent =>
    withJuzPart(c, { index, part: null });
