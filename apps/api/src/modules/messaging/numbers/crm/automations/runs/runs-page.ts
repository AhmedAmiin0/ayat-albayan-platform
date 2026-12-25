import { automationRunSchema, type AutomationRun } from '@ab/shared';
import type { RunRecord } from '@/modules/messaging/numbers/crm/automations/store';

/** «<started_at>|<id>»: the keyset of the log, newest first. */
export function cursorOf(cursor: string | undefined): { at: string; id: string } | null {
  const [at, id] = cursor?.split('|') ?? [];
  const valid = at !== undefined && id !== undefined && !Number.isNaN(Date.parse(at));
  return valid ? { at, id } : null;
}

export function nextCursor(found: readonly RunRecord[], page: number): string | null {
  const last = found.length > page ? found[page - 1] : undefined;
  return last === undefined ? null : `${last.started_at}|${last.id}`;
}

/** Names only for who may read the inbox; null names otherwise. */
export function toRunRows(
  rows: readonly RunRecord[],
  names: ReadonlyMap<string, string | null> | null,
): AutomationRun[] {
  return rows.map((r) =>
    automationRunSchema.parse({ ...r, contact_name: names?.get(r.contact_id) ?? null }),
  );
}
