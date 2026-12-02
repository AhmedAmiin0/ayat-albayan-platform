import { AFTER_FIELDS, DONE_FIELDS, REPORT_RUBRICS, type FormValues, type TextKey } from '@ab/shared';

type Finder = (v: FormValues, needsText: (k: TextKey) => boolean) => string | null;

const FINDERS: Readonly<Partial<Record<string, Finder>>> = {
  missing_attendance: () => 'attendance',
  missing_grades: (v) => REPORT_RUBRICS.find((r) => !v.grades[r]) ?? 'overall',
  missing_text: (v, needsText) =>
    [...DONE_FIELDS, ...AFTER_FIELDS].find((k) => needsText(k) && !v[k].trim()) ?? null,
};

/** The question a failed send scrolls to; null for a problem no single question owns. */
export function firstInvalidQuestion(
  problem: string | null,
  v: FormValues,
  needsText: (k: TextKey) => boolean,
): string | null {
  return FINDERS[problem ?? '']?.(v, needsText) ?? null;
}
