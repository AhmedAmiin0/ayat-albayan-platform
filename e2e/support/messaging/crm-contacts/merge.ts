import type { Tx } from '../../core/rls';
import { contactIdOf, lead, newField, newTag } from './rows';

// The two-lead world of the merge specs (migration 20261229000165).

export const KEPT_PHONE = '+966500007959';
export const MERGED_PHONE = '+966500007960';

export interface Pair {
  kept: string;
  merged: string;
  keptLead: string;
  mergedLead: string;
  tag: string;
  field: string;
}

/** Two lead contacts; the merged one holds a tag, a value both hold, and a handle. */
export async function twoLeads(tx: Tx): Promise<Pair> {
  const keptLead = await lead(tx, { phone: KEPT_PHONE, name: 'عميل يبقى' });
  const mergedLead = await lead(tx, { phone: MERGED_PHONE, name: 'عميل مكرر' });
  const kept = await contactIdOf(tx, KEPT_PHONE);
  const merged = await contactIdOf(tx, MERGED_PHONE);
  const tag = await newTag(tx, 'e2e-contacts-merge');
  const field = await newField(tx, 'e2e-contacts-merge');
  await tx`insert into public.contact_tags (contact_id, tag_id) values (${merged}, ${tag})`;
  await tx`insert into public.contact_field_values (contact_id, field_id, value) values
    (${kept}, ${field}, 'قيمة الباقي'), (${merged}, ${field}, 'قيمة المدمج')`;
  await tx`insert into public.contact_handles (contact_id, channel, handle)
    values (${merged}, 'messenger', 'e2e.merge.7960')`;
  return { kept, merged, keptLead, mergedLead, tag, field };
}

export async function merge(
  tx: Tx,
  input: { kept: string; merged: string; by: string },
): Promise<string | undefined> {
  const [r] = await tx<{ r: string }[]>`select public.crm_contacts_merge(${input.kept}::uuid,
    ${input.merged}::uuid, ${input.by}::uuid) as r`;
  return r?.r;
}

export async function contactExists(tx: Tx, id: string): Promise<boolean> {
  const [r] = await tx<{ n: number }[]>`select count(*)::int as n from public.contacts
    where id = ${id}`;
  return r?.n === 1;
}

export async function identityGaps(tx: Tx): Promise<number> {
  const [p] = await tx<{ n: number }[]>`select identity_gaps::int as n
    from public.crm_conversation_parity()`;
  if (!p) throw new Error('no parity row');
  return p.n;
}
