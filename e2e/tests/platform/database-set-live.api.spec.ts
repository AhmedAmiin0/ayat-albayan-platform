import { expect, test } from '@playwright/test';
import { seedTeacherRow, seedUser } from '../../support/core/db';
import { resetAbrar, withSql } from '../../support/core/schedule';
import { USERS } from '../../support/core/users';
import { seedPortalFamily } from '../../support/people/family-portal';
import { joined, listening, SET, signedIn } from '../../support/platform/database-set';
import type { SetClient } from '../../support/platform/database-set.types';
import {
  guardianLogin,
  invitedChannel,
  openChannel,
  saveCardsAgain,
  withFamilyChat,
  writeRow,
} from '../../support/platform/live-rows';

// The three ways of live messages against our own database set, each alone: a changed row, a signal
// sent by the database, presence. For each one a person the rules let in and one they refuse.

/** The rules said no; a lost connection gives another reason. */
const REFUSED = /^CHANNEL_ERROR: .*Unauthorized/;
const WITHIN = { timeout: 10_000 };
/** New for each try: a second one after a failure must not stumble over the first login. */
const newStranger = () =>
  ({
    email: `stranger-${Date.now()}@e2e.local`,
    password: 'Stranger-e2e-123',
    role: 'teacher',
    fullName: 'معلمة أخرى',
  }) as const;

const ROWS = { schema: 'public', table: 'channel_messages' } as const;
interface Row {
  body: string;
}

/** Every body that this person is told of, whatever the channel. */
async function hears(client: SetClient): Promise<string[]> {
  const bodies: string[] = [];
  const channel = client
    .channel('rows')
    .on<Row>('postgres_changes', { ...ROWS, event: 'INSERT' }, (e) => bodies.push(e.new.body));
  expect(await listening(channel)).toBe('ok');
  return bodies;
}

/** The same for rows saved again. */
async function hearsSaves(client: SetClient): Promise<string[]> {
  const bodies: string[] = [];
  const channel = client
    .channel('saves')
    .on<Row>('postgres_changes', { ...ROWS, event: 'UPDATE' }, (e) => bodies.push(e.new.body));
  expect(await listening(channel)).toBe('ok');
  return bodies;
}

const idOf = async (client: SetClient): Promise<string> => {
  const { data } = await client.auth.getSession();
  if (!data.session) throw new Error('no session');
  return data.session.user.id;
};
const closed = async (...clients: SetClient[]): Promise<void> => {
  await Promise.all(clients.map((client) => client.removeAllChannels()));
};

test.describe('our own database set: live messages', () => {
  test.skip(!SET, 'needs our own database set');
  test.beforeEach(() => test.skip(test.info().project.name !== 'desktop', 'API only: one run'));

  test('row change: each teacher hears of her own student only', async () => {
    const { first, second } = await seedPortalFamily();
    const other = newStranger();
    const strangerRow = await seedTeacherRow(await seedUser(other), other.fullName);
    const hers = await openChannel(first.id, await resetAbrar());
    const others = await openChannel(second.id, strangerRow);
    const [teacher, stranger] = [await signedIn(USERS.teacher), await signedIn(other)];
    const [heard, strangerHeard] = [await hears(teacher), await hears(stranger)];
    await writeRow(hers, 'for the teacher');
    await expect.poll(() => heard, WITHIN).toEqual(['for the teacher']);
    // Her own row comes after it: had the first one been told to her, it would stand before.
    await writeRow(others, 'for the stranger');
    await expect.poll(() => strangerHeard, WITHIN).toEqual(['for the stranger']);
    expect(heard).toEqual(['for the teacher']);
    await closed(teacher, stranger);
  });

  test('row saved again unchanged: a guardian hears it for her own child only', async () => {
    const teacherId = await resetAbrar();
    const n = String(Date.now()).slice(-8);
    const [hers, strangers] = [`+9665${n}`, `+9715${n}`];
    const own = await invitedChannel({ phone: hers, teacherId, body: 'own child' });
    const other = await invitedChannel({ phone: strangers, teacherId, body: 'another child' });
    const login = await guardianLogin(hers);
    await withFamilyChat(async () => {
      const guardian = await signedIn(login);
      const heard = await hearsSaves(guardian);
      await saveCardsAgain(other);
      await saveCardsAgain(own);
      await expect.poll(() => heard, WITHIN).toEqual(['own child']);
      await closed(guardian);
    });
  });

  test('sent signal: the staff hear which chat moved, a teacher cannot join', async () => {
    const { phone } = await seedPortalFamily();
    const [admin, teacher] = [await signedIn(USERS.admin), await signedIn(USERS.teacher)];
    const inbox = (client: SetClient) =>
      client.channel('inbox:staff', { config: { private: true } });
    const phones: unknown[] = [];
    const staff = inbox(admin).on('broadcast', { event: 'thread_changed' }, ({ payload }) =>
      phones.push(payload.phone),
    );
    expect(await joined(staff)).toBe('SUBSCRIBED');
    expect(await joined(inbox(teacher))).toMatch(REFUSED);
    await withSql(
      (sql) => sql`insert into public.messages (direction, status, phone_e164, body)
        values ('outbound', 'sent', ${phone}, 'live')`,
    );
    await expect.poll(() => phones, WITHIN).toContain(phone);
    await closed(admin, teacher);
  });

  test('presence: the admin sees the teacher come, a teacher cannot watch the admin', async () => {
    const [admin, teacher] = [await signedIn(USERS.admin), await signedIn(USERS.teacher)];
    const [adminId, teacherId] = [await idOf(admin), await idOf(teacher)];
    // Without «enabled» the live part asks the rules for signals alone and refuses the topic.
    const topic = (client: SetClient, id: string) =>
      client.channel(`presence:${id}`, {
        config: { private: true, presence: { key: id, enabled: true } },
      });
    const watched = topic(admin, teacherId).on('presence', { event: 'sync' }, () => undefined);
    expect(await joined(watched)).toBe('SUBSCRIBED');
    expect(Object.keys(watched.presenceState())).toEqual([]);
    const own = topic(teacher, teacherId);
    expect(await joined(own)).toBe('SUBSCRIBED');
    expect(await own.track({ at: 'now' })).toBe('ok');
    await expect.poll(() => Object.keys(watched.presenceState()), WITHIN).toEqual([teacherId]);
    expect(await joined(topic(teacher, adminId))).toMatch(REFUSED);
    await closed(admin, teacher);
  });
});
