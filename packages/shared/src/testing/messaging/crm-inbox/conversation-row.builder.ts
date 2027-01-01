import type { ConversationChannel, ConversationStatus } from '@ab/catalog';
import type { CrmInboxPerson, CrmInboxRow } from '../../../messaging';

const BASE: CrmInboxRow = {
  conversation_id: 'c1000000-0000-4000-8000-000000000001',
  thread: '+966598917071',
  channel: 'whatsapp',
  status: 'pending',
  assignee: null,
  snoozed_until: null,
  last_message_at: '2026-12-18T07:05:00.000Z',
  my_unread: 0,
  display_name: 'أم سارة',
  last_preview: 'السلام عليكم، متى موعد الحلقة؟',
};

interface ConversationRowBuilder {
  assignedTo: (person: CrmInboxPerson | null) => ConversationRowBuilder;
  heldByOther: () => ConversationRowBuilder;
  withStatus: (status: ConversationStatus) => ConversationRowBuilder;
  snoozedUntil: (until: string) => ConversationRowBuilder;
  onChannel: (channel: ConversationChannel) => ConversationRowBuilder;
  unread: (count: number) => ConversationRowBuilder;
  named: (name: string | null) => ConversationRowBuilder;
  withThread: (thread: string) => ConversationRowBuilder;
  previewing: (text: string | null) => ConversationRowBuilder;
  lastMessage: (last: Partial<CrmInboxRow>) => ConversationRowBuilder;
  build: () => CrmInboxRow;
}

/** One row of GET /crm/inbox/conversations: `aConversationRow().assignedTo(hind).build()`. */
export function aConversationRow(row: CrmInboxRow = BASE): ConversationRowBuilder {
  return {
    assignedTo: (assignee) => aConversationRow({ ...row, assignee }),
    heldByOther: () => aConversationRow({ ...row, assignee: null, held: true }),
    withStatus: (status) => aConversationRow({ ...row, status, snoozed_until: null }),
    snoozedUntil: (until) => aConversationRow({ ...row, status: 'snoozed', snoozed_until: until }),
    onChannel: (channel) => aConversationRow({ ...row, channel }),
    unread: (count) => aConversationRow({ ...row, my_unread: count }),
    named: (name) => aConversationRow({ ...row, display_name: name }),
    withThread: (thread) => aConversationRow({ ...row, thread }),
    previewing: (text) => aConversationRow({ ...row, last_preview: text }),
    lastMessage: (last) => aConversationRow({ ...row, ...last }),
    build: () => row,
  };
}
