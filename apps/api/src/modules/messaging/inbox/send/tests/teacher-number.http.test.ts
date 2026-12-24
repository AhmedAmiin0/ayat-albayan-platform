import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { messageRow } from '@/modules/messaging/whatsapp/sender/sender.fakes';
import { PHONE } from '@/modules/messaging/inbox/inbox.fakes';
import { refUrl } from '@/modules/messaging/inbox/teacher-ref.fakes';
import {
  primeTeacherInbox,
  type App,
} from '@/modules/messaging/inbox/teacher-threads/refs/tests/contract.fakes';
import { inboxApp } from '@/modules/messaging/inbox/test-app';

const REQ = 'c0000000-0000-4000-8000-000000000003';
const TEXT = 'اتصلوا على 0501234567';

describe('a number a teacher types in her own text (R-TCH-03, R-MSG-05)', () => {
  let t: App;
  beforeAll(async () => {
    t = await inboxApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => primeTeacherInbox(t));

  const send = async (text = TEXT) => {
    const url = `${refUrl(PHONE)}/text`;
    const body = { text, clientRequestId: REQ };
    const res = await t.call({ method: 'POST', url, token: 'teacher', body });
    const { body: shown, replayed, same_request } = res.json();
    return { shown, replayed, same_request };
  };

  it('goes to the family as she typed it; the answer hides it and says the row is new', async () => {
    t.queries.enqueue.mockImplementation(async (row: object) => messageRow({ ...row, id: 'm9' }));
    expect(await send()).toEqual({
      shown: 'اتصلوا على •••',
      replayed: false,
      same_request: false,
    });
    expect(t.queries.enqueue).toHaveBeenCalledWith(expect.objectContaining({ body: TEXT }));
  });

  it.each([
    ['the same text after a lost answer is known as this very text', TEXT, true],
    ['another number under the same id is not', 'اتصلوا على 0507654321', false],
  ])('%s', async (_name, text, same) => {
    const first = messageRow({ id: 'm9', status: 'sent', template_key: null, body: TEXT });
    t.queries.enqueue.mockResolvedValue({ ...first, replayed: true });
    expect(await send(text)).toMatchObject({ replayed: true, same_request: same });
  });
});
