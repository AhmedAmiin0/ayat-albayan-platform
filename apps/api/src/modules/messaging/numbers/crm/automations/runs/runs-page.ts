import { id, instant } from '@ab/core';
import { automationRunSchema, type AutomationRun } from '@ab/shared';
import { z } from 'zod';
import type { RunRecord } from '@/modules/messaging/numbers/crm/automations/store';

/** «<started_at>|<id>»: the keyset of the log, newest first. */
const cursorSchema = z.tuple([instant, id()]);

/** A cursor that does not parse starts the log from the newest row; it never reaches a filter. */
export function cursorOf(cursor: string | undefined): { at: string; id: string } | null {
  const parsed = cursorSchema.safeParse(cursor?.split('|'));
  return parsed.success ? { at: parsed.data[0], id: parsed.data[1] } : null;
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
