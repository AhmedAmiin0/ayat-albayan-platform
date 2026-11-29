import type { SalesHistoryEntry } from '@ab/shared';
import { t } from '@ab/web-kit';
import { formatDate } from '@/features/sales/leads';

type StatusChange = SalesHistoryEntry['status_changes'][number];

const STATUS: Record<string, string | undefined> = t.enums.subscriptionStatus;
const h = t.sales.history;

export const status = (s: string | null): string => (s ? (STATUS[s] ?? s) : '—');

export const fill = (text: string, values: Record<string, string>): string =>
  Object.entries(values).reduce((out, [k, v]) => out.replace(`{${k}}`, v), text);

/** `from` null means the subscription was created. */
export function changeText(change: StatusChange): string {
  const to = status(change.to);
  const what = change.from
    ? fill(h.changed, { from: status(change.from), to })
    : fill(h.created, { to });
  return `${formatDate(change.at)} — ${what}`;
}
