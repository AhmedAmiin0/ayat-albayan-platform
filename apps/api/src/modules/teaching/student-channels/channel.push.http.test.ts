import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeExpo, fakePushDb, fakeWeb, flushPushes, pushService } from '@/common/push/push.fakes';
import { PushService } from '@/common/push/push.service';
import { channelApp, messageRow, ST, type Who } from './channel.fakes';
import { UPLOADED } from './testing/channel-extras.fakes';

type App = Awaited<ReturnType<typeof channelApp>>;
const TEACHER = `/teachers/me/channels/${ST}`;
const PORTAL = `/portal/students/${ST}/channel`;
const CLIENT = 'a8000000-0000-4000-8000-000000000001';

/** Everyone with a phone: the chat's own people, then people who are not in it. */
const ROLES: Record<string, string> = {
  ...{ 'p-t1': 'teacher', 'p-g': 'guardian', 'p-s': 'student', 'p-sa': 'sales' },
  ...{ 'p-t2': 'teacher', 'p-g2': 'guardian', 'p-c': 'student' },
  ...{ 'p-ad': 'admin', 'p-sb': 'sales', 'p-as': 'assistant' },
};
const phoneOf = (id: string) => `ExponentPushToken[${id}]`;
const PROFILES = Object.entries(ROLES).map(([id, role]) => ({
  id,
  role,
  push_tokens: [phoneOf(id)],
}));

// docs/31 §2 item 7, from the send route to what Expo is handed: nothing between them is faked.
describe('a chat message on the other side’s phones', () => {
  const expo = fakeExpo();
  const browsers = fakeWeb();
  let t: App;
  beforeAll(async () => {
    const { db } = fakePushDb(PROFILES);
    const push = pushService(db, { transport: expo.transport, web: browsers.web });
    t = await channelApp({ overrides: [[PushService, push]] });
  });
  afterAll(() => t.app.close());
  beforeEach(() => vi.clearAllMocks());

  async function pushed(who: Who, base: string, post: object) {
    const res = await t.post(`${base}/messages`, who, post);
    expect(res.statusCode).toBe(201);
    await flushPushes();
    return expo.transport.mock.calls.flatMap(([messages]) => messages);
  }

  it.each([
    { who: 'teacher', base: TEACHER, name: 'أبرار', hears: ['p-g', 'p-s', 'p-sa'] },
    { who: 'guardian', base: PORTAL, name: 'أم سلمى', hears: ['p-t1', 'p-s', 'p-sa'] },
    { who: 'student', base: PORTAL, name: 'الطالب', hears: ['p-t1', 'p-g', 'p-sa'] },
  ])('of the $who: the others in the chat, nobody else, urgent', async ({ who, base, ...to }) => {
    const messages = await pushed(who, base, { body: 'الحلقة غدًا' });
    expect(messages).toEqual(
      to.hears.map((id) => ({
        to: phoneOf(id),
        title: 'رسالة في محادثة سلمى',
        body: `${to.name}: الحلقة غدًا`,
        data: { kind: 'channel_message', studentId: ST },
        sound: 'default',
        channelId: 'default',
        priority: 'high',
      })),
    );
    const urgent = expect.objectContaining({ tag: 'channel_message:m2', urgency: 'high' });
    expect(browsers.send.mock.calls).toEqual(to.hears.map((id) => [id, urgent]));
  });

  it.each([
    { how: 'plain', typed: '+201000000123', others: '•••0123' },
    { how: 'slashed', typed: '010/00000123', others: '010/•••0123' },
    { how: 'spaced Arabic', typed: '٠١٠ ٠٠٠٠ ٠١٢٣', others: '•••٠١٢٣' },
  ])('a $how number the family types: no digit of it reaches the teacher', async (number) => {
    const body = `رقمي ${number.typed}`;
    const messages = await pushed('guardian', PORTAL, { body });
    const shown = messages.map((m) => [m.to, m.body]);
    expect(shown).toEqual([
      [phoneOf('p-t1'), 'أم سلمى: رقمي •••'],
      [phoneOf('p-s'), `أم سلمى: رقمي ${number.others}`],
      [phoneOf('p-sa'), `أم سلمى: رقمي ${number.others}`],
    ]);
    expect(browsers.send.mock.calls).toEqual(
      messages.map((m) => [expect.any(String), expect.objectContaining({ body: m.body })]),
    );
  });

  it('a number cut by the end of the preview shows the teacher none of its digits', async () => {
    const body = `${'ا'.repeat(52)} 0100_0000_123`;
    const [teacher] = await pushed('guardian', PORTAL, { body });
    expect(teacher).toMatchObject({ to: phoneOf('p-t1') });
    expect(teacher?.body).not.toMatch(/\p{Nd}/u);
  });

  it('a file without a caption says what it is, never its name', async () => {
    const attachment = { mime: 'image/jpeg', size: 2048, name: 'رقمي.jpg', path: UPLOADED };
    const messages = await pushed('guardian', PORTAL, { attachment });
    expect(messages.map((m) => m.body)).toEqual(Array(3).fill('أم سلمى: صورة'));
    expect(JSON.stringify(messages)).not.toContain('رقمي');
  });

  it('a resend, found first or lost at the insert, rings no phone again', async () => {
    const stored = messageRow({ id: 'm9', sender_profile_id: 'p-g', client_id: CLIENT });
    const again = { body: 'سلام', client_id: CLIENT };
    t.queries.byClientId.mockResolvedValueOnce(stored);
    expect(await pushed('guardian', PORTAL, again)).toEqual([]);
    t.queries.insert.mockResolvedValueOnce({ row: stored, created: false });
    expect(await pushed('guardian', PORTAL, again)).toEqual([]);
  });
});
