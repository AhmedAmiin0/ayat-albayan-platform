import { t, type FilterPill } from '@ab/mobile-kit';
import type { LeadView } from '@ab/shared';

export const NONE = '';

/** None first, then a holder missing from the sales list, then every sales person. */
export function assignItems(
  lead: LeadView,
  people: readonly { id: string; name: string }[],
): FilterPill<string>[] {
  const current = lead.assigned_to ?? NONE;
  const known = !current || people.some((p) => p.id === current);
  return [
    { value: NONE, label: t.sales.assign.none },
    ...(known ? [] : [{ value: current, label: lead.assigned_to_name ?? current }]),
    ...people.map((p) => ({ value: p.id, label: p.name })),
  ];
}
