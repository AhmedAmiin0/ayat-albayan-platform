import { teacherName } from '@ab/schedule';
import type { TeacherEarningView } from '@ab/money';
import { t, locale } from '@ab/mobile-kit';

type Selection = Map<string, TeacherEarningView>;

/** A tick adds the session, a second tick removes it. */
export function toggled(m: Selection, row: TeacherEarningView): Selection {
  const next = new Map(m);
  if (!next.delete(row.id)) next.set(row.id, row);
  return next;
}

export function earningsTitle(teacher: Parameters<typeof teacherName>[0] | undefined): string {
  return teacher ? `${t.earnings.title} · ${teacherName(teacher, locale)}` : t.earnings.title;
}

/** With nothing ticked, the button pays everything outstanding. */
export const payLabel = (count: number): string =>
  count > 0 ? t.earnings.payChosen.replace('{count}', String(count)) : t.earnings.pay;

export const canPay = (outstanding: number | undefined): boolean =>
  outstanding !== undefined && outstanding > 0;
