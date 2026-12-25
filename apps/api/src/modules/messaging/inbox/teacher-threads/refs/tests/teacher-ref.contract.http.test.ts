import { THREAD_REF_RE } from '@ab/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PHONE } from '@/modules/messaging/inbox/inbox.fakes';
import { REQ, TARGET_ID } from '@/modules/messaging/inbox/reactions/reaction.fakes';
import { refOf, refUrl } from '@/modules/messaging/inbox/teacher-ref.fakes';
import { inboxApp } from '@/modules/messaging/inbox/test-app';
import { FRESH, OTHER, OWN, primeTeacherInbox, SRC, TYPED, type App } from './contract.fakes';

// docs/71 Part 2: no answer a teacher gets from the inbox carries a phone number or a wamid.
/** Fails on an E.164-looking value, a fixture phone with or without +, a typed one or a wamid. */
function expectNoPhone(label: string, body: string): void {
  for (const phone of [PHONE.slice(1), OWN.slice(1), OTHER.slice(1), TYPED]) {
    expect([label, body.includes(phone)]).toEqual([label, false]);
  }
  expect([label, /\+\d{7,15}/.test(body), body.includes('wamid.')]).toEqual([label, false, false]);
}

const send = { text: `أهلًا، اتصلوا على ${TYPED}`, clientRequestId: REQ };
/** The answer to a sent text repeats what she typed; everything else in it is checked. */
const withoutHerText = (body: string): string => body.replace(JSON.stringify(send.text), '""');
const words = (q: string): string => `search?q=${encodeURIComponent(q)}`;

/** The routes of a chat for one caller; `key` names the chat: a teacher's ref, staff's phone. */
function walk(key: string) {
  const chat = `/threads/${encodeURIComponent(key)}`;
  return [
    { label: 'threads list', method: 'GET', url: '/threads' },
    { label: 'thread page', method: 'GET', url: chat },
    { label: 'delta', method: 'GET', url: `${chat}?after=${encodeURIComponent(FRESH)}` },
    { label: 'sync', method: 'GET', url: '/threads/sync' },
    { label: 'global search', method: 'GET', url: `/threads/${words('درس')}` },
    { label: 'chat search', method: 'GET', url: `${chat}/${words('خالتها')}` },
    { label: 'send text', method: 'POST', url: `${chat}/text`, body: send },
    {
      label: 'forward',
      method: 'POST',
      url: '/threads/forward',
      body: { messageId: SRC, targets: [key], clientRequestId: REQ },
    },
    {
      label: 'reaction',
      method: 'PUT',
      url: `${chat}/messages/${TARGET_ID}/reaction`,
      body: { emoji: '👍', clientRequestId: REQ },
    },
  ] as const;
}

describe('teacher thread refs: the inbox contract (docs/71 Part 2, R-TCH-03, R-MSG-05)', () => {
  let t: App;
  beforeAll(async () => {
    t = await inboxApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => primeTeacherInbox(t));

  it.each(walk(refOf(PHONE)).map((w) => [w.label, w]))(
    '%s: answered, no phone and no wamid in it',
    async (_l, w) => {
      const res = await t.call({ ...w, token: 'teacher' });
      expect([w.label, res.statusCode < 300]).toEqual([w.label, true]);
      expectNoPhone(w.label, withoutHerText(res.body));
    },
  );

  it('the answer to a sent text repeats it once, in its body', async () => {
    const res = await t.call({ ...walk(refOf(PHONE))[6], token: 'teacher' });
    expect(res.json()).toMatchObject({ body: send.text, phone_e164: refOf(PHONE) });
    expect(res.body.split(TYPED)).toHaveLength(2);
  });

  it.each(['sales', 'admin'])('the same walk as %s still carries the number', async (token) => {
    // A forward answers with the ids of the copies only, so it has no text to show.
    for (const w of walk(PHONE).filter(({ label }) => label !== 'forward')) {
      const res = await t.call({ ...w, token });
      expect([w.label, res.statusCode < 300]).toEqual([w.label, true]);
      expect([w.label, res.body.includes(TYPED)]).toEqual([w.label, true]);
    }
  });

  it('the chat is keyed by its ref everywhere; a phone-only name is null', async () => {
    const list = (await t.call({ method: 'GET', url: '/threads', token: 'teacher' })).json();
    expect(list.items[0]).toMatchObject({ phone_e164: refOf(PHONE), display_name: null });
    expect(THREAD_REF_RE.test(list.items[0].phone_e164)).toBe(true);
    const page = (await t.call({ method: 'GET', url: refUrl(PHONE), token: 'teacher' })).json();
    expect(page.messages[0]).toMatchObject({ phone_e164: refOf(PHONE), reply_to_wa_id: null });
  });
});
