import { t } from '@ab/web-kit';
import type { TimeOffDraft } from '@/features/people/teachers/time-off/time-off';
import type { DaysProblem } from '@/features/people/teachers/time-off/time-off.types';
import type { DayErrors } from './TimeOffDialog.types';

const W = t.hr.standIn.web.daysProblem;
const { required, endBeforeStart } = t.common;
/** The words of any form, which this one keeps while the leave part is off. */
const FORM = { from: required, to: required, order: endBeforeStart };

type Typed = { ok: true } | { ok: false; problem: DaysProblem };

/** What is wrong with the days, said at the first day that is missing, else at the last day. */
export function dayErrors(typed: Typed, { from }: TimeOffDraft, on: boolean): DayErrors {
  if (typed.ok) return {};
  const words = on ? W : FORM;
  if (typed.problem === 'order') return { to: words.order };
  return from === '' ? { from: words.from } : { to: words.to };
}
