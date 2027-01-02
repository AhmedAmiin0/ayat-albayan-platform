import { counted } from '@ab/core';
import type { StaffPaperKind } from '@ab/shared';
import { t } from '@ab/web-kit';

const K = t.hr.paperKinds;
const YEAR = 12;

const dayText = (days: number): string => (days === 0 ? K.lastDay : counted(K.days, days));

export const remindTexts = (kind: StaffPaperKind): string[] => kind.remind_days.map(dayText);

const spanText = (months: number): string =>
  months % YEAR === 0 ? counted(K.keepYears, months / YEAR) : counted(K.keepMonths, months);

/** How long the paper stays after the work ended; none set = never deleted. */
export function keepText({ keep_months }: StaffPaperKind): string {
  const fixed = new Map([
    [null, K.keepNone],
    [0, K.keepZero],
  ]);
  return fixed.get(keep_months) ?? spanText(keep_months ?? 0);
}
