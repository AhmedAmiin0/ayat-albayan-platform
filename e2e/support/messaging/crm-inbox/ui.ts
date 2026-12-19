import { withSql } from '../../core/schedule';

// Database reads for the gated inbox's UI spec (crm-inbox.spec.ts): what its clicks wrote.

interface ChatState {
  status: string;
  assignee_id: string | null;
  notes: number;
}

/** The phone's WhatsApp conversation: its status, its owner and how many internal notes it has. */
export async function chatState(phone: string): Promise<ChatState | undefined> {
  return withSql(async (sql) => {
    const [row] = await sql<ChatState[]>`select c.status::text as status, c.assignee_id,
        (select count(*)::int from public.conversation_notes n where n.conversation_id = c.id)
          as notes
      from public.conversations c where c.channel = 'whatsapp' and c.external_id = ${phone}`;
    return row;
  });
}
