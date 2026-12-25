import { LEAVE_CHOICES } from '@ab/shared';
import { t } from '@ab/web-kit';
import type { RowNames } from '@/features/teaching/schedule/stand-in/decisions';

const S = t.hr.standIn;

export const DECISION_OPTIONS = LEAVE_CHOICES.map((value) => ({ value, label: S.choices[value] }));

export const decisionLabel = ({ student, when }: RowNames): string =>
  S.web.decisionOf.replace('{student}', student).replace('{when}', when);
