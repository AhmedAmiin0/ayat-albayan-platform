import type { OutboxRow } from './outbox.schemas';

/** Milliseconds first; then the text, whose last digits are the microseconds a Date drops. */
const byAge = (a: OutboxRow, b: OutboxRow): number =>
  Date.parse(a.occurred_at) - Date.parse(b.occurred_at) ||
  Number(a.occurred_at > b.occurred_at) - Number(a.occurred_at < b.occurred_at);

/** The claim picks the oldest due rows but returns them in any order. */
export const oldestFirst = (rows: readonly OutboxRow[]): OutboxRow[] => rows.toSorted(byAge);
