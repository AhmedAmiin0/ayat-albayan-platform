import type { Tx } from '../../core/rls';

// crm_inbox_page (migration 20261223000130) called as the API does, with the service role's
// rights (the spec's owner connection).

export interface PageQuery {
  viewer: string;
  tab: 'mine' | 'unassigned' | 'all';
  status?: 'open' | 'pending' | 'snoozed' | 'closed';
  assignee?: string;
  asRole?: 'sales' | 'teacher';
  hide?: readonly string[];
  after?: { at: string; phone: string };
  limit?: number;
}

export interface PageRow {
  conversation_id: string;
  phone_e164: string;
  status: string;
  assignee_id: string | null;
  last_message_at: string;
  my_unread: number;
}

/** Absent fields reach the function as null: the query travels as one JSON value. */
export async function inboxPage(tx: Tx, q: PageQuery): Promise<PageRow[]> {
  const args = tx.json({ limit: 100, ...q, hide: q.hide ? [...q.hide] : undefined });
  return tx<PageRow[]>`with q as (select ${args}::jsonb as j)
    select p.conversation_id, p.phone_e164, p.status::text as status, p.assignee_id,
      p.last_message_at::text as last_message_at, p.my_unread
    from q, public.crm_inbox_page((q.j ->> 'viewer')::uuid, q.j ->> 'tab',
      (q.j ->> 'status')::public.conversation_status, (q.j ->> 'assignee')::uuid, null,
      q.j ->> 'asRole',
      (select array_agg(h) from jsonb_array_elements_text(q.j -> 'hide') h),
      (q.j #>> '{after,at}')::timestamptz, q.j #>> '{after,phone}', (q.j ->> 'limit')::int) p`;
}

/** The page's phones among `phones` (the database holds other specs' chats too), in page order. */
export async function phonesSeen(
  tx: Tx,
  input: { query: PageQuery; phones: readonly string[] },
): Promise<string[]> {
  const rows = await inboxPage(tx, input.query);
  return rows.map((r) => r.phone_e164).filter((p) => input.phones.includes(p));
}
