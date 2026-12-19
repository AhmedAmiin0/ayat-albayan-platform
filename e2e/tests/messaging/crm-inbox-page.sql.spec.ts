import { expect, test } from '@playwright/test';
import { rolledBack } from '../../support/core/rls';
import { inboxPage, phonesSeen, type PageQuery } from '../../support/messaging/crm-inbox/page';
import { holdKeys, message } from '../../support/messaging/crm-inbox/rows';
import {
  ASSIGNED,
  LEAD,
  OTHER,
  OWN,
  PHONES,
  PUPIL,
  inboxWorld,
} from '../../support/messaging/crm-inbox/world';

// docs/77-crm-inbox-plan read path (migration 20261227000130): the admin and sales see every
// WhatsApp chat as today, plus their tabs; keys come from role_permissions, never from the
// caller. Rolled back; database only.

const ALL = [LEAD, PUPIL, OTHER, ASSIGNED];
const seen = (tx: Parameters<typeof phonesSeen>[0], q: Omit<PageQuery, 'hide'>) =>
  phonesSeen(tx, { query: { ...q, hide: [OWN] }, phones: PHONES });

test.describe('crm_inbox_page: admin and sales (20261227000130)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('the admin sees every chat but the hidden number, per tab, status and assignee', async () => {
    await rolledBack(async (tx) => {
      const w = await inboxWorld(tx);
      expect(await seen(tx, { viewer: w.admin, tab: 'all' })).toEqual(ALL);
      expect(await seen(tx, { viewer: w.admin, tab: 'mine' })).toEqual([OTHER]);
      expect(await seen(tx, { viewer: w.admin, tab: 'unassigned' })).toEqual([LEAD, PUPIL]);
      await message(tx, { phone: OTHER, direction: 'outbound', ago: -35, by: w.admin });
      expect(await seen(tx, { viewer: w.admin, tab: 'all', status: 'open' })).toEqual([OTHER]);
      expect(await seen(tx, { viewer: w.admin, tab: 'all', assignee: w.teacher })).toEqual([
        ASSIGNED,
      ]);
    });
  });

  test('sales with the system keys: every chat, and the unassigned ones to claim', async () => {
    await rolledBack(async (tx) => {
      const w = await inboxWorld(tx);
      expect(await seen(tx, { viewer: w.sales, tab: 'all' })).toEqual(ALL);
      expect(await seen(tx, { viewer: w.sales, tab: 'unassigned' })).toEqual([LEAD, PUPIL]);
      expect(await seen(tx, { viewer: w.sales, tab: 'mine' })).toEqual([]);
    });
  });

  test("sales without read_all or claim still see today's set, and no unassigned tab", async () => {
    await rolledBack(async (tx) => {
      const w = await inboxWorld(tx);
      await holdKeys(tx, { profile: w.sales, base: 'sales', keys: ['inbox.read'] });
      expect(await seen(tx, { viewer: w.sales, tab: 'all' })).toEqual(ALL);
      expect(await seen(tx, { viewer: w.sales, tab: 'unassigned' })).toEqual([]);
    });
  });

  test('without inbox.read, or disabled, the page is empty', async () => {
    await rolledBack(async (tx) => {
      const w = await inboxWorld(tx);
      await holdKeys(tx, { profile: w.sales, base: 'sales', keys: ['inbox.read_all'] });
      expect(await seen(tx, { viewer: w.sales, tab: 'all' })).toEqual([]);
      await tx`update public.profiles set disabled_at = now() where id = ${w.admin}`;
      expect(await seen(tx, { viewer: w.admin, tab: 'all' })).toEqual([]);
    });
  });

  test('preview-as needs inbox.preview_as and takes the system role keys', async () => {
    await rolledBack(async (tx) => {
      const w = await inboxWorld(tx);
      expect(await seen(tx, { viewer: w.admin, tab: 'all', asRole: 'sales' })).toEqual(ALL);
      expect(await seen(tx, { viewer: w.admin, tab: 'all', asRole: 'teacher' })).toEqual([OTHER]);
      expect(await seen(tx, { viewer: w.sales, tab: 'all', asRole: 'sales' })).toEqual([]);
    });
  });

  test('an unknown tab is refused', async () => {
    await rolledBack(async (tx) => {
      const w = await inboxWorld(tx);
      const page = tx.savepoint(
        (sp) => sp`select * from public.crm_inbox_page(${w.admin}::uuid, 'everything', null, null,
          null, null, null, null, null, 10)`,
      );
      await expect(page).rejects.toThrow(/unknown tab/);
    });
  });

  test('pages by keyset, newest first, without a gap or a repeat', async () => {
    await rolledBack(async (tx) => {
      const w = await inboxWorld(tx);
      const first = await inboxPage(tx, { viewer: w.admin, tab: 'all', hide: [OWN], limit: 2 });
      expect(first.map((r) => r.phone_e164)).toEqual([LEAD, PUPIL]);
      const last = first[1];
      if (!last) throw new Error('no second row');
      const after = { at: last.last_message_at, phone: last.phone_e164 };
      const next = await inboxPage(tx, {
        ...{ viewer: w.admin, tab: 'all', hide: [OWN] },
        ...{ limit: 2, after },
      });
      expect(next.map((r) => r.phone_e164)).toEqual([OTHER, ASSIGNED]);
    });
  });

  test("my_unread counts the viewer's inbound after their own read mark", async () => {
    await rolledBack(async (tx) => {
      const w = await inboxWorld(tx);
      await message(tx, { phone: LEAD, direction: 'inbound', ago: -55 });
      await tx`insert into public.conversation_reads (profile_id, conversation_id, last_read_at)
        select ${w.admin}, c.id, now() + interval '52 minutes' from public.conversations c
        where c.channel = 'whatsapp' and c.external_id = ${LEAD}`;
      const unread = async (viewer: string) => {
        const rows = await inboxPage(tx, { viewer, tab: 'all', hide: [OWN] });
        return rows.find((r) => r.phone_e164 === LEAD)?.my_unread;
      };
      expect(await unread(w.admin)).toBe(1);
      expect(await unread(w.sales)).toBe(2);
    });
  });
});
