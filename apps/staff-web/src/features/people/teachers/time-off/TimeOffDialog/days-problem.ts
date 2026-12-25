import { t } from '@ab/web-kit';
import type { DaysProblem } from '@/features/people/teachers/time-off/time-off.types';

type ProblemWords = Readonly<Record<DaysProblem, string>>;

/** The words of any form, which this one keeps while the leave part is off. */
const FORM: ProblemWords = { missing: t.common.required, order: t.common.endBeforeStart };

/** The box stands under the reason, which may stay empty, so it has to name the days. */
export const problemWords = (on: boolean): ProblemWords =>
  on ? t.hr.standIn.web.daysProblem : FORM;
