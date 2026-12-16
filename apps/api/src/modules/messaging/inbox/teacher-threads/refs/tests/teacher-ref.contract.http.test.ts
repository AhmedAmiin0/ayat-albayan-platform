import { THREAD_REF_RE } from '@ab/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PHONE } from '@/modules/messaging/inbox/inbox.fakes';
import { REQ, TARGET_ID } from '@/modules/messaging/inbox/reactions/reaction.fakes';
import { refOf, refUrl } from '@/modules/messaging/inbox/teacher-ref.fakes';
import { inboxApp } from '@/modules/messaging/inbox/test-app';
import { FRESH, OTHER, OWN, primeTeacherInbox, SRC, type App } from './contract.fakes';

// docs/71 Part 2: no answer a teacher gets from the inbox carries a phone number or a wamid.
/** Fails on an E.164-looking value, a fixture phone with or without +, or a wamid. */
function expectNoPhone(label: string, body: string): void {
  for (const phone of [PHONE, OWN, OTHER]) {
    expect([label, body.includes(phone.slice(1))]).toEqual([label, false]);
  }
  expect([label, /\+\d{7,15}/.test(body), body.includes('wamid.')]).toEqual([label, false, false]);
}

const send = { text: 'أهلًا', clientRequestId: REQ };
const WALK = [
  { label: 'threads list', method: 'GET', url: '/threads' },
  { label: 'thread page', method: 'GET', url: refUrl(PHONE) },
  { label: 'delta', method: 'GET', url: refUrl(PHONE, `?after=${encodeURIComponent(FRESH)}`) },
  { label: 'sync', method: 'GET', url: '/threads/sync' },
  { label: 'global search', method: 'GET', url: '/threads/search?q=%D8%AF%D8%B1%D8%B3' },
  { label: 'chat search', method: 'GET', url: refUrl(PHONE, '/search?q=x') },
  { label: 'send text', method: 'POST', url: refUrl(PHONE, '/text'), body: send },
  {
    label: 'forward',
    method: 'POST',
    url: '/threads/forward',
    body: { messageId: SRC, targets: [refOf(PHONE)], clientRequestId: REQ },
  },
  {
    label: 'reaction',
    method: 'PUT',
    url: refUrl(PHONE, `/messages/${TARGET_ID}/reaction`),
    body: { emoji: '👍', clientRequestId: REQ },
  },
] as const;

describe('teacher thread refs: the inbox contract (docs/71 Part 2, R-TCH-03, R-MSG-05)', () => {
  let t: App;
  beforeAll(async () => {
    t = await inboxApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => primeTeacherInbox(t));

  it.each(WALK.map((w) => [w.label, w]))(
    '%s: answered, no phone and no wamid in it',
    async (_l, w) => {
      const res = await t.call({ ...w, token: 'teacher' });
      expect([w.label, res.statusCode < 300]).toEqual([w.label, true]);
      expectNoPhone(w.label, res.body);
    },
  );

  it('the chat is keyed by its ref everywhere; a phone-only name is masked', async () => {
    const list = (await t.call({ method: 'GET', url: '/threads', token: 'teacher' })).json();
    expect(list.items[0]).toMatchObject({ phone_e164: refOf(PHONE), display_name: '•••' });
    expect(THREAD_REF_RE.test(list.items[0].phone_e164)).toBe(true);
    const page = (await t.call({ method: 'GET', url: refUrl(PHONE), token: 'teacher' })).json();
    expect(page.messages[0]).toMatchObject({ phone_e164: refOf(PHONE), reply_to_wa_id: null });
  });
});
