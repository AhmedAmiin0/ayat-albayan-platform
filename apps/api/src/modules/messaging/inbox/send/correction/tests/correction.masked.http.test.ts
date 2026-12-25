import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { messageRow } from '@/modules/messaging/whatsapp/sender/sender.fakes';
import { PHONE, threadRow } from '@/modules/messaging/inbox/inbox.fakes';
import { CorrectionRepo } from '@/modules/messaging/inbox/send/correction/correction.repo';
import { target } from '@/modules/messaging/inbox/send/correction/correction.fakes';
import { refUrl } from '@/modules/messaging/inbox/teacher-ref.fakes';
import {
  primeTeacherInbox,
  type App,
} from '@/modules/messaging/inbox/teacher-threads/refs/tests/contract.fakes';
import { ADMIN, inboxApp, TEACHER } from '@/modules/messaging/inbox/test-app';
import { ThreadQuotes } from '@/modules/messaging/inbox/threads/thread-quotes';

const REQ = 'c0000000-0000-4000-8000-0000000000c7';
const ORIGINAL = target();
const STORED = 'درس الغد الساعة خمسة، اتصلوا على 0501234567';
const SHOWN = 'درس الغد الساعة ستة، اتصلوا على •••';

describe('a teacher corrects a text whose number she reads as ••• (R-TCH-03)', () => {
  let t: App;
  beforeAll(async () => {
    t = await inboxApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    primeTeacherInbox(t);
    t.queries.thread.mockResolvedValue(threadRow({ last_inbound_at: new Date().toISOString() }));
    vi.spyOn(t.app.get(ThreadQuotes), 'target').mockResolvedValue({
      reply_to_message_id: ORIGINAL.id,
      reply_to_wa_id: 'wamid.O',
    });
  });

  const correct = async (text: string, by = { token: 'teacher', id: TEACHER.id }) => {
    const row = target({ created_by: by.id, body: STORED });
    vi.spyOn(t.app.get(CorrectionRepo), 'target').mockResolvedValue(row);
    t.queries.enqueue.mockImplementation(async (m: object) => messageRow({ ...m, id: 'm9' }));
    const chat = by.token === 'teacher' ? refUrl(PHONE) : `/threads/${encodeURIComponent(PHONE)}`;
    const body = { text, clientRequestId: REQ, correctsId: ORIGINAL.id };
    return t.call({ method: 'POST', url: `${chat}/text`, token: by.token, body });
  };

  it('with the mask in it: 400 number_hidden, and the family gets nothing', async () => {
    const res = await correct(SHOWN);
    expect([res.statusCode, res.json().code]).toEqual([400, 'number_hidden']);
    expect(t.queries.enqueue).not.toHaveBeenCalled();
  });

  it.each(['درس الغد الساعة ستة، اتصلوا على 0501234567', 'درس الغد الساعة ستة'])(
    '«%s» goes as typed',
    async (text) => {
      expect((await correct(text)).statusCode).toBe(201);
      const sent = expect.objectContaining({ correction_text: text });
      expect(t.queries.enqueue).toHaveBeenCalledWith(sent);
    },
  );

  it('an admin reads the whole number, so three dots of theirs are their own', async () => {
    expect((await correct(SHOWN, { token: 'admin', id: ADMIN.id })).statusCode).toBe(201);
  });
});
