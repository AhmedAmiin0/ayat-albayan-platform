import { expect, test } from '@playwright/test';
import { as, rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';

// Migration 20261231000100: one list of marketing stops per address. A lead's own stop
// (follow_up_paused_by = 'lead') opens one, twice is harmless, a staff pause is no stop, and a
// staff resume ends the stop the lead path made, deleting a lead ends nothing, and an address is
// checked as the e164 domain checks it. Nobody signed in reads or writes the list.
// Migration 20261231000500: the stop and allow functions keep one open stop per address.

const PHONE = '+966500071001';
const OTHER = '+966500071002';

const openStops = async (tx: Tx, phone: string) =>
  tx<{ source: string }[]>`select source from public.message_opt_outs
    where channel = 'whatsapp' and external_id = ${phone} and ended_at is null`;

const newLead = async (tx: Tx, phone: string): Promise<string> => {
  const [l] = await tx<{ id: string }[]>`insert into public.leads (phone_e164, name)
    values (${phone}, 'عميل تجريبي') returning id`;
  if (!l) throw new Error('lead not written');
  return l.id;
};

const pause = (tx: Tx, id: string, by: string | null) =>
  tx`update public.leads set follow_up_paused = ${by !== null}, follow_up_paused_by = ${by}
    where id = ${id}`;

test.describe('message_opt_outs (20261231000100)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test("a lead's own stop opens one stop, twice is harmless", async () => {
    await rolledBack(async (tx) => {
      const id = await newLead(tx, PHONE);
      await pause(tx, id, 'lead');
      await pause(tx, id, 'lead');
      await tx`update public.leads set follow_up_paused_by = null where id = ${id}`;
      await pause(tx, id, 'lead');
      expect(await openStops(tx, PHONE)).toEqual([{ source: 'word' }]);
      const [all] = await tx<{ n: number }[]>`select count(*)::int as n
        from public.message_opt_outs where external_id = ${PHONE}`;
      expect(all?.n).toBe(2);
    });
  });

  test('a staff pause is no stop of the person', async () => {
    await rolledBack(async (tx) => {
      const id = await newLead(tx, OTHER);
      await pause(tx, id, 'admin');
      expect(await openStops(tx, OTHER)).toEqual([]);
    });
  });

  test('a staff resume ends the stop of the lead path, not a family one', async () => {
    await rolledBack(async (tx) => {
      const id = await newLead(tx, PHONE);
      await pause(tx, id, 'lead');
      await pause(tx, id, null);
      expect(await openStops(tx, PHONE)).toEqual([]);
      await tx`insert into public.message_opt_outs (channel, external_id, source)
        values ('whatsapp', ${PHONE}, 'family')`;
      await pause(tx, id, 'lead');
      await pause(tx, id, null);
      expect(await openStops(tx, PHONE)).toEqual([{ source: 'family' }]);
    });
  });

  test('a lead inserted already stopped opens a stop', async () => {
    await rolledBack(async (tx) => {
      await tx`insert into public.leads (phone_e164, name, follow_up_paused, follow_up_paused_by)
        values (${PHONE}, 'عميل تجريبي', true, 'lead')`;
      expect(await openStops(tx, PHONE)).toEqual([{ source: 'word' }]);
    });
  });

  test("deleting a lead keeps the person's own stop: it belongs to the address", async () => {
    await rolledBack(async (tx) => {
      const id = await newLead(tx, PHONE);
      await pause(tx, id, 'lead');
      await tx`delete from public.leads where id = ${id}`;
      expect(await openStops(tx, PHONE)).toEqual([{ source: 'word' }]);
      const [trigger] = await tx<{ n: number }[]>`select count(*)::int as n from pg_trigger
        where tgname = 'leads_opt_out_end_on_delete'`;
      expect(trigger?.n).toBe(0);
    });
  });

  test('a whatsapp address must be E.164 and one open stop per address', async () => {
    await rolledBack(async (tx) => {
      const bad = tx.savepoint(
        (s) => s`insert into public.message_opt_outs
        (channel, external_id, source) values ('whatsapp', '0500071001', 'staff')`,
      );
      await expect(bad).rejects.toThrow(/message_opt_outs_whatsapp_e164/);
      const short = tx.savepoint(
        (s) => s`insert into public.message_opt_outs
        (channel, external_id, source) values ('whatsapp', '+9665000', 'staff')`,
      );
      await expect(short).rejects.toThrow(/message_opt_outs_whatsapp_e164/);
      await tx`insert into public.message_opt_outs (channel, external_id, source)
        values ('instagram', 'ig-e2e-1', 'staff')`;
      const twice = tx.savepoint(
        (s) => s`insert into public.message_opt_outs
        (channel, external_id, source) values ('instagram', 'ig-e2e-1', 'meta')`,
      );
      await expect(twice).rejects.toThrow(/message_opt_outs_open_key/);
    });
  });

  test('stop twice opens one stop; allow ends it; a later stop is a new row', async () => {
    await rolledBack(async (tx) => {
      const stop = () => tx<{ n: number }[]>`select public.message_opt_outs_stop('whatsapp',
        array[${PHONE}, ${OTHER}, ${PHONE}], 'staff') as n`;
      expect((await stop())[0]?.n).toBe(2);
      expect((await stop())[0]?.n).toBe(0);
      const [allowed] = await tx<{ n: number }[]>`select public.message_opt_outs_allow('whatsapp',
        array[${PHONE}], 'family') as n`;
      expect(allowed?.n).toBe(1);
      expect(await openStops(tx, PHONE)).toEqual([]);
      expect(await openStops(tx, OTHER)).toEqual([{ source: 'staff' }]);
      expect((await stop())[0]?.n).toBe(1);
      const [ended] = await tx<{ source: string }[]>`select ended_source as source
        from public.message_opt_outs where external_id = ${PHONE} and ended_at is not null`;
      expect(ended?.source).toBe('family');
    });
  });

  test('nobody signed in reads or writes the list', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      await tx`insert into public.message_opt_outs (channel, external_id, source)
        values ('whatsapp', ${PHONE}, 'staff')`;
      const read = tx.savepoint(() =>
        as(tx, admin, () => tx`select id from public.message_opt_outs`),
      );
      await expect(read).rejects.toThrow(/permission denied/);
    });
  });
});
