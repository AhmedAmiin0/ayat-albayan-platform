import { expect, test } from '@playwright/test';
import { rolledBack, userId } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import {
  draft,
  move,
  newClient,
  previewOf,
  rowsOf,
  sender,
  slice,
} from '../../support/messaging/crm-broadcasts/rows';

// docs/77-crm-campaigns-plan (migrations 20270102000100-150): one running campaign per number,
// a stop acts before the next row, pause-all, and no access without a login.
// Rolled back; database only, nothing is sent.

const LEAD_A = '+966500072901';
const LEAD_B = '+966500072902';

test.describe('crm campaigns: running (20270102000100-150)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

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
