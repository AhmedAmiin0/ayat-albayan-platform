import type { Tx } from '../../core/rls';

// crm_contacts_page (migration 20261229000150) called as the API does, with the service role's
// rights. Absent fields reach the function as null: the query travels as one JSON value.

export interface ContactsQuery {
  viewer: string;
  view: 'all' | 'leads' | 'guardians' | 'unowned';
  search?: string;
  tag?: string;
  channel?: 'whatsapp' | 'instagram' | 'messenger';
  stage?: string;
  owner?: string;
  field?: string;
  fieldValue?: string;
  digits?: string;
  after?: { at: string | null; id: string };
  limit?: number;
}

export interface ContactsRow {
  contact_id: string;
  last_contact_at: string | null;
  owner_id: string | null;
  stage: string | null;
}

export async function contactsPage(tx: Tx, q: ContactsQuery): Promise<ContactsRow[]> {
  const args = tx.json({ limit: 100, ...q });
  return tx<ContactsRow[]>`with q as (select ${args}::jsonb as j)
    select p.contact_id, p.last_contact_at::text as last_contact_at, p.owner_id, p.stage
    from q, public.crm_contacts_page((q.j ->> 'viewer')::uuid, q.j ->> 'view',
      q.j ->> 'search', (q.j ->> 'tag')::uuid, (q.j ->> 'channel')::public.conversation_channel,
      q.j ->> 'stage', (q.j ->> 'owner')::uuid, (q.j ->> 'field')::uuid, q.j ->> 'fieldValue',
      q.j ->> 'digits', (q.j #>> '{after,at}')::timestamptz, (q.j #>> '{after,id}')::uuid,
      (q.j ->> 'limit')::int) p`;
}

/** The page's contacts among `ids` (the database holds other specs' contacts too), in order. */
export async function contactsSeen(
  tx: Tx,
  input: { query: ContactsQuery; ids: readonly string[] },
): Promise<string[]> {
  const rows = await contactsPage(tx, input.query);
  return rows.map((r) => r.contact_id).filter((id) => input.ids.includes(id));
}
