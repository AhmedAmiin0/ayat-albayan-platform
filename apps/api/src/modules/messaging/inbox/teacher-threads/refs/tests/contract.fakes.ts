// Test fixtures for the teacher ref contract tests (test-only, excluded from the build).
import { vi } from 'vitest';
import { messageRow } from '@/modules/messaging/whatsapp/sender/sender.fakes';
import { PHONE, threadRow } from '@/modules/messaging/inbox/inbox.fakes';
import { TARGET_ID, target } from '@/modules/messaging/inbox/reactions/reaction.fakes';
import { ReactionRepo } from '@/modules/messaging/inbox/reactions/reaction.repo';
import { NO_PEOPLE, TEACHER, type inboxApp } from '@/modules/messaging/inbox/test-app';

export type App = Awaited<ReturnType<typeof inboxApp>>;
export const OWN = '+201001234567';
export const OTHER = '+966559999999';
/** The number of someone outside the chat, as a person types one into a message. */
export const TYPED = '055 999 9999';
export const FRESH = new Date(Date.now() - 3_600_000).toISOString();
const ME = { id: 'tch-1', display_name_ar: 'أبرار', phone_e164: OWN };
export const SRC = 'a0000000-0000-4000-8000-0000000000f1';
const inbound = messageRow({
  id: TARGET_ID,
  direction: 'inbound',
  status: 'delivered',
  phone_e164: PHONE,
  template_key: null,
  body: `السلام عليكم، هذا رقم خالتها ${TYPED}`,
  wa_message_id: 'wamid.IN',
  reply_to_wa_id: 'wamid.Q',
  interactive_payload: { from: '966501234567', context: { id: 'wamid.C' } },
  created_at: FRESH,
});
const synced = { ...inbound, updated_at: FRESH };
const thread = threadRow({
  display_name: '966501234567',
  guardian_name: 'أم ياسمين',
  last_body: `هذا رقم خالتها ${TYPED}`,
  last_inbound_at: FRESH,
  last_chat_inbound_at: FRESH,
  guardian_id: 'c0000000-0000-4000-8000-000000000001',
});
const HIT = {
  id: TARGET_ID,
  created_at: FRESH,
  body: `درس الغد مع خالتها ${TYPED}`,
  media_name: null,
  template_key: null,
  direction: 'inbound',
  media_mime: null,
  phone_e164: PHONE,
  display_name: '+966 50 123 4567',
};

/** A linked teacher (scope: PHONE and her own number); every read answers rows with phones. */
export function primeTeacherInbox(t: App): void {
  vi.resetAllMocks();
  vi.restoreAllMocks();
  const rq = t.app.get(ReactionRepo);
  vi.spyOn(rq, 'target').mockResolvedValue({ ...target(), created_at: FRESH });
  vi.spyOn(rq, 'queued').mockResolvedValue(false);
  vi.spyOn(rq, 'setOurs').mockResolvedValue();
  vi.spyOn(rq, 'supersede').mockResolvedValue();
  t.teacher.teacher.mockImplementation(async (id: string) => (id === TEACHER.id ? ME : null));
  t.teacher.phones.mockResolvedValue([PHONE, OWN]);
  t.teacher.unread.mockResolvedValue(new Map([[PHONE, 1]]));
  t.teacher.guardianStudents.mockResolvedValue([]);
  t.teacher.myStudentIds.mockResolvedValue(new Set());
  t.queries.list.mockResolvedValue({ items: [thread], total: 1 });
  t.queries.thread.mockResolvedValue(thread);
  t.queries.messages.mockResolvedValue([inbound]);
  t.queries.lessons.mockResolvedValue([]);
  t.queries.numberWindows.mockResolvedValue([]);
  t.queries.enqueue.mockImplementation(async (row: object) =>
    messageRow({
      ...row,
      id: 'b0000000-0000-4000-8000-0000000000a1',
      status: 'queued',
      template_key: null,
    }),
  );
  t.queries.get.mockImplementation(async (id: string) =>
    messageRow({ ...inbound, id, direction: id === SRC ? 'inbound' : 'outbound' }),
  );
  t.delta.newer.mockResolvedValue([inbound]);
  t.delta.pending.mockResolvedValue([]);
  t.sync.page.mockResolvedValue([synced]);
  t.sync.tombstones.mockResolvedValue([]);
  t.search.rows.mockResolvedValue([{ ...inbound, created_at: FRESH }]);
  t.messageSearch.search.mockResolvedValue([HIT]);
  t.client.configured.mockReturnValue(true);
  staffReads(t);
}

/** What the same routes read for staff only: the chat's people, their tags, the read receipt. */
function staffReads(t: App): void {
  t.queries.people.mockResolvedValue(NO_PEOPLE);
  t.queries.familyTags.mockResolvedValue(new Map());
  t.queries.unsupported.mockImplementation(async <T>(rows: T[]) => rows);
  t.queries.markInboundRead.mockResolvedValue([]);
}
