import { expect, test } from '@playwright/test';
import { rolledBack, userId } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import {
  draft,
  family,
  move,
  newClient,
  previewOf,
  rowsOf,
  sender,
  slice,
} from '../../support/messaging/crm-broadcasts/rows';

// docs/77-crm-campaigns-plan (migrations 20270102000100-150): who may be reached, the count a
// person confirms is the count that starts, nobody twice, and a stop acts before the next row.
// Rolled back; database only, nothing is sent.

const LEAD_A = '+966500072901';
const LEAD_B = '+966500072902';
const FAMILY = '+966500072903';

test.describe('crm campaigns (20270102000100-150)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a stopped person and a family without the tick are never sent', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const id = await sender(tx);
      const a = await newClient(tx, LEAD_A);
      const b = await newClient(tx, LEAD_B);
      const f = await family(tx, FAMILY);
      await tx`select public.message_opt_outs_stop('whatsapp', array[${LEAD_B}], 'staff')`;
      const campaign = await draft(tx, { senderId: id, people: [a, b, f] });
      const seen = await previewOf(tx, admin, campaign);
      expect(seen).toMatchObject({ total: 1, left_out: { stopped: 1 } });
      const started = await move(tx, {
        id: campaign,
        from: 'draft',
        to: 'running',
        version: 1,
        seen,
      });
      expect(started.changed).toBe(true);
      await slice(tx, id);
      expect(await rowsOf(tx, campaign)).toEqual([{ phone_e164: LEAD_A }]);
    });
  });

  test('a family only with the tick', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const id = await sender(tx);
      const f = await family(tx, FAMILY);
      const campaign = await draft(tx, { senderId: id, people: [f], families: true });
      expect((await previewOf(tx, admin, campaign)).total).toBe(1);
    });
  });

  test('a count that changed since the review starts nothing', async () => {
    await rolledBack(async (tx) => {
      const id = await sender(tx);
      const a = await newClient(tx, LEAD_A);
      const campaign = await draft(tx, { senderId: id, people: [a] });
      const stale = { total: 2, left_out: {} };
      const refused = tx.savepoint(
        (s) =>
          s`select public.crm_broadcast_move(${campaign}, null, 'draft', 'running', 1,
          ${s.json(stale)})`,
      );
      await expect(refused).rejects.toThrow(/estimate_changed/);
      const [b] = await tx<{ state: string; n: number }[]>`select state,
        (select count(*)::int from public.crm_broadcast_people where broadcast_id = ${campaign}) n
        from public.crm_broadcasts where id = ${campaign}`;
      expect(b).toEqual({ state: 'draft', n: 0 });
    });
  });

  test('two passes, a repeated start, a pause and a resume never queue a person twice', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const id = await sender(tx);
      const a = await newClient(tx, LEAD_A);
      const campaign = await draft(tx, { senderId: id, people: [a] });
      const seen = await previewOf(tx, admin, campaign);
      await move(tx, { id: campaign, from: 'draft', to: 'running', version: 1, seen });
      expect(
        (await move(tx, { id: campaign, from: 'draft', to: 'running', version: 1, seen })).changed,
      ).toBe(false);
      await slice(tx, id);
      await slice(tx, id);
      await move(tx, { id: campaign, from: 'running', to: 'paused', version: 2 });
      await move(tx, { id: campaign, from: 'paused', to: 'running', version: 3 });
      await slice(tx, id);
      expect(await rowsOf(tx, campaign)).toHaveLength(1);
    });
  });

  test('one running campaign per number: the second start is sender_busy', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const id = await sender(tx);
      const a = await newClient(tx, LEAD_A);
      const b = await newClient(tx, LEAD_B);
      const one = await draft(tx, { senderId: id, people: [a] });
      const two = await draft(tx, { senderId: id, people: [b] });
      await move(tx, {
        id: one,
        from: 'draft',
        to: 'running',
        version: 1,
        seen: await previewOf(tx, admin, one),
      });
      const busy = await move(tx, {
        id: two,
        from: 'draft',
        to: 'running',
        version: 1,
        seen: await previewOf(tx, admin, two),
      });
      expect(busy).toMatchObject({ changed: false, code: 'sender_busy' });
    });
  });

  test('a stop after the start acts before the row is written', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const id = await sender(tx);
      const a = await newClient(tx, LEAD_A);
      const campaign = await draft(tx, { senderId: id, people: [a] });
      await move(tx, {
        id: campaign,
        from: 'draft',
        to: 'running',
        version: 1,
        seen: await previewOf(tx, admin, campaign),
      });
      await tx`select public.message_opt_outs_stop('whatsapp', array[${LEAD_A}], 'word')`;
      await slice(tx, id);
      expect(await rowsOf(tx, campaign)).toEqual([]);
      const [p] = await tx<{ state: string; reason: string }[]>`select state, reason
        from public.crm_broadcast_people where broadcast_id = ${campaign}`;
      expect(p).toEqual({ state: 'stopped', reason: 'stopped' });
    });
  });

  test('a row its owner dropped stops the person; pause-all pauses without a version', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const id = await sender(tx);
      const a = await newClient(tx, LEAD_A);
      const campaign = await draft(tx, { senderId: id, people: [a] });
      await move(tx, {
        id: campaign,
        from: 'draft',
        to: 'running',
        version: 1,
        seen: await previewOf(tx, admin, campaign),
      });
      await slice(tx, id);
      await tx`update public.messages set status = 'failed', error_code = 'dropped',
        error_text = 'wrote_after_start' where origin_id = ${campaign}`;
      await slice(tx, id);
      const [p] = await tx<{ reason: string }[]>`select reason from public.crm_broadcast_people
        where broadcast_id = ${campaign}`;
      expect(p?.reason).toBe('wrote_after_start');
      const [n] = await tx<
        { n: number }[]
      >`select public.crm_broadcasts_pause_all('section_off') n`;
      expect(n?.n).toBe(1);
      const [b] = await tx<{ state: string }[]>`select state from public.crm_broadcasts
        where id = ${campaign}`;
      expect(b?.state).toBe('paused');
    });
  });

  test('nobody signed in reads or writes a campaign', async () => {
    await rolledBack(async (tx) => {
      await tx`set local role authenticated`;
      const read = tx.savepoint((s) => s`select id from public.crm_broadcasts`);
      await expect(read).rejects.toThrow(/permission denied/);
    });
  });
});
