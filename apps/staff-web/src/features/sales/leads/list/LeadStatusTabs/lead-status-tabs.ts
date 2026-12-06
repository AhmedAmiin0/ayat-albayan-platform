import { LEAD_STATUSES } from '@ab/catalog';
import type { LeadStatusCount } from '@ab/shared';
import { t, type TabOption } from '@ab/web-kit';
import type { StatusTab } from './LeadStatusTabs.types';

const GROUP_STARTS: ReadonlySet<string> = new Set(['new', 'no_reply']);

/** The label and count spoken apart, not run together as one word. */
const spoken = (label: string, count: number | undefined) =>
  count === undefined
    ? undefined
    : t.leads.tabCount.replace('{status}', label).replace('{n}', String(count));

const tabOf = (value: StatusTab, label: string, count: number | undefined) => ({
  value,
  label,
  count,
  ariaLabel: spoken(label, count),
});

/** Funnel order (LEAD_STATUSES) grouped as in docs/07 §9; counts only once they are known. */
export function statusTabs(counts: readonly LeadStatusCount[] | undefined): TabOption<StatusTab>[] {
  const byStatus = new Map(counts?.map((c) => [c.status, c.n]));
  const total = counts?.reduce((sum, c) => sum + c.n, 0);
  return [
    tabOf('all', t.leads.filterAll, total),
    ...LEAD_STATUSES.map((s) => ({
      ...tabOf(s, t.enums.leadStatus[s], counts && (byStatus.get(s) ?? 0)),
      separatorBefore: GROUP_STARTS.has(s),
    })),
  ];
}
