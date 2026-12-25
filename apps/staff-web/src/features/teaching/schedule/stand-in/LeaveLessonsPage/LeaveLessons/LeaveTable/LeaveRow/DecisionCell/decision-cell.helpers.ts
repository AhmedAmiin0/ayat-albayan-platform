import type { CoverRow } from '@ab/shared';
import { t } from '@ab/web-kit';
import { choicesOf, type RowNames } from '@/features/teaching/schedule/stand-in/decisions';

const S = t.hr.standIn;

export const optionsOf = (row: CoverRow) =>
  choicesOf(row).map((value) => ({ value, label: S.choices[value] }));

export const decisionLabel = ({ student, when }: RowNames): string =>
  S.web.decisionOf.replace('{student}', student).replace('{when}', when);
