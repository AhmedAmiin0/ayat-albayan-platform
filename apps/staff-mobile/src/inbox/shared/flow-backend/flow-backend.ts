import type { ForwardResult, MessageView, ThreadForward, ThreadView } from '@ab/shared';
import { searchDigits } from '@ab/core';
import { FakeBackend } from '@/test/fake-backend';
import { family, child } from '@/inbox/subscription/people-fixtures';
import {
  detail,
  message,
  meetReminder,
  plainReminder,
  sentText,
  uid,
} from '@/inbox/shared/thread-fixtures';
import { GUARDIAN_PHONE, guardianThread, initialLog, leadThread, LESSON } from './chats';
import type { Chats, Log } from './chats.types';

// An in-memory chats API for the inbox flows: GET /threads (search, unread), GET /threads/:phone,
// POST …/text and …/template (the thread's last_* move with each send, like the real list), and
// POST /threads/forward (a copy into each open chat; a closed one is skipped, as the API does).

type Query = Record<string, string>;

const unreadOk = (r: ThreadView, query: Query) => query.unread !== 'true' || r.unread_count > 0;
function searchOk(r: ThreadView, search: string): boolean {
  const digits = searchDigits(search);
  return digits ? r.phone_e164.includes(digits) : (r.display_name ?? '').includes(search.trim());
}
const canForward = (to: ThreadView | undefined) =>
  Boolean(to?.session_open) || Boolean(to?.try_after_window);
const guardianExtras = (phone: string) =>
  phone === GUARDIAN_PHONE ? { lessons: [LESSON], people: family([child()]) } : { lessons: [] };

const recorder = (rows: ThreadView[], log: Log) => (phone: string, row: MessageView) => {
  const at = new Date().toISOString();
  const sent = message({ ...row, phone_e164: phone, status: 'sent', created_at: at });
  log[phone] = [...(log[phone] ?? []), sent];
  const i = rows.findIndex((r) => r.phone_e164 === phone);
  const current = rows[i];
  if (current) rows[i] = { ...current, ...lastSent(sent) };
  return sent;
};
const lastSent = (sent: MessageView) => ({
  last_message_id: sent.id,
  last_direction: 'outbound' as const,
  last_body: sent.body,
  last_status: 'sent' as const,
  last_message_at: sent.created_at,
  unread_count: 0,
});

function readRoutes(backend: FakeBackend, { rows, log }: Chats): void {
  backend
    .on('GET /threads', ({ query }) => {
      const search = query.search ?? '';
      const items = rows
        .filter((r) => unreadOk(r, query) && searchOk(r, search))
        .sort((a, b) => b.last_message_at.localeCompare(a.last_message_at));
      return { items, total: items.length, page: 1, pageSize: 25 };
    })
    .on('GET /threads/:phone', ({ params }) => {
      const phone = params.phone ?? '';
      const row = rows.find((r) => r.phone_e164 === phone) ?? leadThread;
      return detail(log[phone] ?? [], { thread: row, ...guardianExtras(phone) });
    })
    .on('GET /messages/gate', () => ({ open: true, reason: null, queued: 0 }))
    .on('GET /messaging/templates', () => [plainReminder, meetReminder])
    .on('GET /leads', () => ({ items: [], total: 0, page: 1, pageSize: 5 }));
}

function forwardOne(chats: Chats, source: MessageView | undefined) {
  return (phone: string): ForwardResult => {
    const to = chats.rows.find((r) => r.phone_e164 === phone);
    if (!canForward(to)) return { phone, sent: false, reason: 'session_closed' };
    const body = source?.body ?? null;
    const copy = chats.record(phone, message({ id: `fwd-${phone}`, body, forwarded: true }));
    return { phone, sent: true, message_id: copy.id };
  };
}

function sendRoutes(backend: FakeBackend, chats: Chats): void {
  const { log, record } = chats;
  const template = { id: uid('tpl'), body: 'حلقة سهيلة النهاردة — 17:00' };
  backend
    .on('POST /threads/:phone/text', ({ params, body }) => {
      const { text, replyToMessageId } = body as { text: string; replyToMessageId?: string };
      const id = uid(`s${log[params.phone ?? '']?.length ?? 0}`);
      const row = message({ id, body: text, reply_to_message_id: replyToMessageId ?? null });
      return sentText(record(params.phone ?? '', row));
    })
    .on('POST /threads/forward', ({ body }) => {
      const { messageId, targets } = body as ThreadForward;
      const source = Object.values(log)
        .flat()
        .find((m) => m.id === messageId);
      return { results: targets.map(forwardOne(chats, source)) };
    })
    .on('POST /threads/:phone/template', ({ params }) =>
      record(params.phone ?? '', message({ ...template, template_key: 'lesson_reminder_plain' })),
    );
}

export function inboxBackend() {
  const rows = [leadThread, guardianThread];
  const log = initialLog();
  const chats: Chats = { rows, log, record: recorder(rows, log) };
  const backend = new FakeBackend();
  readRoutes(backend, chats);
  sendRoutes(backend, chats);
  return { backend, rows, log };
}
