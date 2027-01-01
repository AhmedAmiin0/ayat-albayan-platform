import { z } from 'zod';
import type { Tx } from '../../core/rls';
import type { SharedWorld } from './lesson-places.types';

// Who stands in the way of a course, and the detail a refusal carries (migration 20261230000120).

export type Flow = 'stop' | 'change' | 'pause' | 'cancel';

interface Tie {
  student_id: string;
  starts_at: string | null;
}

/** The student the office is told to take off first; null while nothing is shared. */
export async function tiedTo(tx: Tx, ask: { sub: string; flow: Flow }): Promise<string | null> {
  const [row] = await tx<{ tie: Tie | null }[]>`select
    public.course_tie(${ask.sub}, ${ask.flow}) as tie`;
  return row?.tie?.student_id ?? null;
}

const raised = z.object({ message: z.string(), detail: z.string().optional() });
const named = z.object({
  student_id: z.string().optional(),
  starts_at: z.string().nullable().optional(),
});

/** The code and the detail of a refusal; 'ok' when it was none. */
export async function refusalOf(tx: Tx, run: (sp: Tx) => PromiseLike<unknown>) {
  const caught = await tx
    .savepoint(async (sp) => run(sp))
    .then(
      () => ({ message: 'ok', detail: undefined }),
      (error: unknown) => raised.parse(error),
    );
  return { code: caught.message, detail: named.parse(JSON.parse(caught.detail || '{}')) };
}

/** A receipt of the rule as a booking stores the first family's: without a family. */
export async function receiptOf(tx: Tx, w: SharedWorld, tag: string): Promise<string> {
  const [row] = await tx<{ id: string }[]>`insert into public.invoices
    (rule_id, kind, storage_path, mime, size_bytes, source, client_request_id)
    values (${w.rule}, 'package', ${`places/${tag}-${w.rule}.png`}, 'image/png', 10, 'upload',
      gen_random_uuid()) returning id`;
  return row?.id ?? '';
}

/** Whose the receipt is: one of the two students, or null while no family is named. */
export async function receiptFamily(tx: Tx, id: string): Promise<string[] | null> {
  const rows = await tx<{ family: string | null; child: string | null }[]>`select
      i.guardian_id as family, s.id as child
    from public.invoices i left join public.students s on s.guardian_id = i.guardian_id
    where i.id = ${id}`;
  return rows[0]?.family ? rows.map((r) => r.child ?? '') : null;
}
