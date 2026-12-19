import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { PHONE, threadRow } from '@/modules/messaging/inbox/inbox.fakes';
import { CorrectionRepo } from '@/modules/messaging/inbox/send/correction/correction.repo';
import { inboxApp } from '@/modules/messaging/inbox/test-app';
import { ThreadQuotes } from '@/modules/messaging/inbox/threads/thread-quotes';

// docs/77-crm-inbox-plan review focus 4: a conversation_notes id is not a messages id, so the
// forward, reply and correction paths, which read only `messages`, refuse it and queue nothing.
const NOTE = 'e0000000-0000-4000-8000-0000000000e1';
const REQ = 'c0000000-0000-4000-8000-0000000000e2';
const FRESH = new Date(Date.now() - 3_600_000).toISOString();
const URL = `/threads/${encodeURIComponent(PHONE)}/text`;
const messagesOnly = () => fakeDb({ messages: [{ data: null }] });

describe('a note id never leaves through the send paths', () => {
  let t: Awaited<ReturnType<typeof inboxApp>>;
  beforeAll(async () => {
    t = await inboxApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.resetAllMocks();
    t.queries.thread.mockResolvedValue(threadRow({ last_inbound_at: FRESH }));
    t.queries.get.mockResolvedValue(null);
  });

  it('forwarded_from: a note id is 404 message_not_found, nothing queued', async () => {
    const res = await t.call({
      method: 'POST',
      url: '/threads/forward',
      body: { messageId: NOTE, targets: [PHONE], clientRequestId: REQ },
    });
    expect([res.statusCode, res.json().code]).toEqual([404, 'message_not_found']);
    expect(t.queries.get).toHaveBeenCalledWith(NOTE);
    expect(t.queries.enqueue).not.toHaveBeenCalled();
  });

  it('reply_to: a note id is 400 reply_not_in_thread, nothing queued', async () => {
    const quotes = new ThreadQuotes(messagesOnly().db);
    vi.spyOn(t.app.get(ThreadQuotes), 'target').mockImplementation((p, id) => quotes.target(p, id));
    const res = await t.call({
      method: 'POST',
      url: URL,
      body: { text: 'نعم', clientRequestId: REQ, replyToMessageId: NOTE },
    });
    expect([res.statusCode, res.json().code]).toEqual([400, 'reply_not_in_thread']);
    expect(t.queries.enqueue).not.toHaveBeenCalled();
  });

  it('corrects: a note id is refused, nothing queued', async () => {
    const repo = new CorrectionRepo(messagesOnly().db);
    vi.spyOn(t.app.get(CorrectionRepo), 'target').mockImplementation((id) => repo.target(id));
    const res = await t.call({
      method: 'POST',
      url: URL,
      body: { text: 'الساعة الخامسة', clientRequestId: REQ, correctsId: NOTE },
    });
    expect([res.statusCode, res.json().code]).toEqual([400, 'correction_not_in_thread']);
    expect(t.queries.enqueue).not.toHaveBeenCalled();
  });

  it('both lookups read the messages table only, by that id', async () => {
    const f = messagesOnly();
    await new CorrectionRepo(f.db).target(NOTE);
    expect(f.calls.filter((c) => c.method === 'eq')).toEqual([
      { table: 'messages', method: 'eq', args: ['id', NOTE] },
    ]);
  });
});
