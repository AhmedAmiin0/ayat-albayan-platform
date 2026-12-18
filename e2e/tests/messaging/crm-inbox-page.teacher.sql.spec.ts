import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../support/core/rls';
import { phonesSeen, type PageQuery } from '../../support/messaging/crm-inbox/page';
import { holdKeys } from '../../support/messaging/crm-inbox/rows';
import {
  ASSIGNED,
  LEAD,
  OTHER,
  OWN,
  PHONES,
  PUPIL,
  inboxWorld,
} from '../../support/messaging/crm-inbox/world';

// docs/77-crm-inbox-plan ownership rules (migration 20261224000130): a teacher keeps today's set
// (teacher_thread_phones: their active students' families) plus the chats assigned to them; the
// unassigned ones only with inbox.claim; every chat only with inbox.read_all. Rolled back.

const seen = (tx: Tx, q: Omit<PageQuery, 'hide'>) =>
  phonesSeen(tx, { query: { ...q, hide: [OWN] }, phones: PHONES });

const today = async (tx: Tx, teacherProfile: string): Promise<string[]> => {
  const rows = await tx<{ phone_e164: string }[]>`select p.phone_e164
    from public.teachers t, public.teacher_thread_phones(t.id) p
    where t.profile_id = ${teacherProfile}`;
  return rows.map((r) => r.phone_e164).filter((p) => p !== OWN && PHONES.some((x) => x === p));
};

test.describe('crm_inbox_page: teachers (20261224000130)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('the system teacher: their families and their chats, no unassigned tab', async () => {
    await rolledBack(async (tx) => {
      const w = await inboxWorld(tx);
      const all = await seen(tx, { viewer: w.teacher, tab: 'all' });
      expect(all).toEqual([PUPIL, ASSIGNED]);
      for (const phone of await today(tx, w.teacher)) expect(all).toContain(phone);
      expect(await seen(tx, { viewer: w.teacher, tab: 'mine' })).toEqual([ASSIGNED]);
      expect(await seen(tx, { viewer: w.teacher, tab: 'unassigned' })).toEqual([]);
    });
  });

  test("with inbox.claim a teacher also sees the unassigned chats, never another's", async () => {
    await rolledBack(async (tx) => {
      const w = await inboxWorld(tx);
      await holdKeys(tx, {
        profile: w.teacher,
        base: 'teacher',
        keys: ['inbox.read', 'inbox.claim'],
      });
      expect(await seen(tx, { viewer: w.teacher, tab: 'all' })).toEqual([LEAD, PUPIL, ASSIGNED]);
      expect(await seen(tx, { viewer: w.teacher, tab: 'unassigned' })).toEqual([LEAD, PUPIL]);
    });
  });

  test('with inbox.read_all a teacher sees every chat', async () => {
    await rolledBack(async (tx) => {
      const w = await inboxWorld(tx);
      await holdKeys(tx, {
        profile: w.teacher,
        base: 'teacher',
        keys: ['inbox.read', 'inbox.read_all'],
      });
      expect(await seen(tx, { viewer: w.teacher, tab: 'all' })).toEqual([
        LEAD,
        PUPIL,
        OTHER,
        ASSIGNED,
      ]);
      expect(await seen(tx, { viewer: w.teacher, tab: 'unassigned' })).toEqual([]);
    });
  });

  test('a teacher role without inbox.read sees nothing', async () => {
    await rolledBack(async (tx) => {
      const w = await inboxWorld(tx);
      await holdKeys(tx, { profile: w.teacher, base: 'teacher', keys: ['inbox.read_all'] });
      expect(await seen(tx, { viewer: w.teacher, tab: 'all' })).toEqual([]);
    });
  });
});
