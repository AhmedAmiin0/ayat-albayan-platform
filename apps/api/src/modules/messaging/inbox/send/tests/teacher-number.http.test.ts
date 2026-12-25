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

/**
 * How every phone app and open tab released before `replayed` was read tells its own text from a
 * replay: by the body alone. An answer that fails it is kept as unconfirmed and sent again.
 */
const installedKnowsIt = (answerBody: string | null, text: string): boolean =>
  (answerBody ?? '').trim() === text.trim();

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

  const first = messageRow({ id: 'm9', status: 'sent', template_key: null, body: TEXT });

  it.each([TEXT, ` ${TEXT} `, 'العام الدراسي 2026-2027'])(
    '«%s» goes to the family as typed, and an installed app knows its answer',
    async (text) => {
      t.queries.enqueue.mockImplementation(async (row: object) => messageRow({ ...row, id: 'm9' }));
      const { shown, ...word } = await send(text);
      expect(word).toEqual({ replayed: false, same_request: false });
      expect(installedKnowsIt(shown, text)).toBe(true);
      const body = expect.stringContaining(text.trim());
      expect(t.queries.enqueue).toHaveBeenCalledWith(expect.objectContaining({ body }));
    },
  );

  it('the same text after a lost answer is known as this very text', async () => {
    t.queries.enqueue.mockResolvedValue({ ...first, replayed: true });
    const { shown, ...word } = await send(TEXT);
    expect(word).toEqual({ replayed: true, same_request: true });
    expect(installedKnowsIt(shown, TEXT)).toBe(true);
  });

  it('another number under the same id is not, and the first one stays hidden', async () => {
    t.queries.enqueue.mockResolvedValue({ ...first, replayed: true });
    const { shown, ...word } = await send('اتصلوا على 0507654321');
    expect(word).toEqual({ replayed: true, same_request: false });
    expect(shown).toBe('اتصلوا على •••');
  });
});
