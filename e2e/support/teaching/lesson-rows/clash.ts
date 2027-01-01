import type { Tx } from '../../core/rls';
import { outcome } from '../teacher-clash';
import { moment } from './moments';

/** An hour asked of raise_teacher_clash. */
interface Slot {
  teacher: string;
  /** From and to, moved from now(). */
  from: string;
  to: string;
  /** The lesson the hour is for, which never stands in its own way. */
  id?: string;
  reason?: string;
}

export const CLASH = 'P0001 teacher_clash';

/** 'ok' when the teachers are free at all these hours, else CLASH. */
export async function askClash(tx: Tx, ...slots: Slot[]): Promise<string> {
  const rows: Record<string, string | null>[] = [];
  for (const s of slots)
    rows.push({
      id: s.id ?? null,
      teacher_id: s.teacher,
      starts_at: await moment(tx, s.from),
      ends_at: await moment(tx, s.to),
      override_reason: s.reason ?? null,
    });
  return outcome(tx, (sp) => sp`select public.raise_teacher_clash(${sp.json(rows)})`);
}
