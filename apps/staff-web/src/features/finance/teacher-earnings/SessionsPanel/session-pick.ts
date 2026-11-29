import type { TeacherEarningView } from '@ab/money';
import type { Pick } from '@/features/finance/teacher-earnings/session-columns';
import type { PickInput } from './SessionsPanel.types';

/** The admin ticks over the visible rows; none when the panel is read only. */
export function sessionPick({ selected, onSelected, rows }: PickInput): Pick | undefined {
  if (!selected || !onSelected) return undefined;
  const change = (fn: (m: Map<string, TeacherEarningView>) => void) => {
    const next = new Map(selected);
    fn(next);
    onSelected(next);
  };
  return {
    selected,
    rows,
    onToggle: (r) =>
      change((m) => {
        if (!m.delete(r.id)) m.set(r.id, r);
      }),
    onToggleAll: (all, on) =>
      change((m) => all.forEach((r) => (on ? m.set(r.id, r) : m.delete(r.id)))),
  };
}
