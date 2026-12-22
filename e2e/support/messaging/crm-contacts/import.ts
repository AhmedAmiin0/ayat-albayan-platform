import type { Tx } from '../../core/rls';

// The import's run as the job drives it (migration 20261229000170): an import row and its parsed
// rows, then chunks handed to crm_contacts_import_apply.

export interface ImportRow {
  row_no: number;
  phone?: string;
  name?: string;
  tag_ids?: string[];
  values?: Record<string, string>;
  handles?: { channel: 'instagram' | 'messenger'; handle: string }[];
  note?: string;
  owner?: string;
}

/** A running import with these row numbers pending (and `invalid` ones already held back). */
export async function newImport(
  tx: Tx,
  input: { by: string; rule: 'fill' | 'replace' | 'skip'; rows: number; invalid?: number[] },
): Promise<string> {
  const [i] = await tx<{ id: string }[]>`insert into public.contact_imports
      (created_by, file_name, status, row_count, settings, started_at)
    values (${input.by}, 'contacts.csv', 'running', ${input.rows},
      ${tx.json({ rule: input.rule })}::jsonb, now()) returning id`;
  if (!i) throw new Error('import not written');
  await tx`insert into public.contact_import_rows (import_id, row_no, cells, state, reason)
    select ${i.id}::uuid, g, array['x'],
      case when g = any (${input.invalid ?? []}::int[]) then 'invalid' else 'pending' end,
      case when g = any (${input.invalid ?? []}::int[]) then 'phone' end
    from generate_series(1, ${input.rows}::int) g`;
  return i.id;
}

interface Applied {
  row_no: number;
  state: string;
  contact_id: string | null;
}

export async function applyChunk(
  tx: Tx,
  input: { id: string; rows: ImportRow[]; by: string },
): Promise<Applied[]> {
  // Sent as text, then cast: a parameter typed jsonb would be encoded a second time.
  const rows = JSON.stringify(input.rows);
  return tx<Applied[]>`select row_no, state, contact_id
    from public.crm_contacts_import_apply(${input.id}::uuid, ${rows}::text::jsonb,
      ${input.by}::uuid) order by row_no`;
}

/** A contact typed in with a phone and nothing official, holding one field value. */
export async function typedContact(
  tx: Tx,
  input: { phone: string; name: string | null; by: string; field: string },
): Promise<string> {
  const [c] = await tx<{ id: string }[]>`select public.crm_contacts_create(${input.name}::text,
    ${input.phone}::text, ${input.by}::uuid, null) as id`;
  if (!c) throw new Error('contact not written');
  await tx`insert into public.contact_field_values (contact_id, field_id, value)
    values (${c.id}, ${input.field}, 'قيمة قديمة')`;
  return c.id;
}

export async function nameOf(tx: Tx, contact: string): Promise<string | null> {
  const [c] = await tx<{ name: string | null }[]>`select display_name as name
    from public.contacts where id = ${contact}`;
  return c?.name ?? null;
}

/** crm_contacts_import_finish with the run's final status; answers the count report. */
export async function finishImport(
  tx: Tx,
  input: { id: string; status: 'finished' | 'failed' },
): Promise<Record<string, number> | undefined> {
  const [r] = await tx<{ totals: Record<string, number> }[]>`
    select public.crm_contacts_import_finish(${input.id}::uuid, ${input.status}) as totals`;
  return r?.totals;
}

/** A contact typed in with a handle and, when given, a phone. */
export async function handleContact(
  tx: Tx,
  input: { handle: string; phone: string | null; by: string },
): Promise<string> {
  const [c] = await tx<{ id: string }[]>`select public.crm_contacts_create('جهة بحساب',
    ${input.phone}::text, ${input.by}::uuid, null) as id`;
  if (!c) throw new Error('contact not written');
  await tx`insert into public.contact_handles (contact_id, channel, handle)
    values (${c.id}, 'instagram', ${input.handle})`;
  return c.id;
}
