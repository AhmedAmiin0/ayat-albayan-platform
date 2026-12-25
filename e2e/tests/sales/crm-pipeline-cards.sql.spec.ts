import { expect, test } from '@playwright/test';
import { rolledBack, userId } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { staffUser } from '../../support/messaging/crm';
import { holdRole } from '../../support/messaging/crm-contacts/world';
import { guardian, lead } from '../../support/messaging/crm-contacts/rows';
import { cardsOf } from '../../support/sales/crm-pipeline/rows';

// docs/77-crm-pipeline-plan «Who is on the board» (migration 20261230000100): pipeline.read on an
// admin or sales base role; a teacher or assistant role is refused whatever its keys say; no
// number and no last message without inbox.read; the goal only with leads.read or for the lead's
// own sales owner; without inbox.read a name holding seven digits or more is null (many leads
// carry their number as their name); the academy's own numbers are never a card. Rolled back;
// database only.

const A = '+966500006001';
const OWN = '+966500006002';

test.describe('crm pipeline cards: who sees what (20261230000100)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('the admin and sales see the card with its number and last message', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const sales = await staffUser(tx, { tag: 'pipeline-sales', role: 'sales' });
      const id = await lead(tx, { phone: A, name: 'عميل المسار' });
      await tx`insert into public.messages (direction, phone_e164, body, line, status)
        values ('inbound', ${A}, 'مرحبا', 'chat', 'delivered')`;
      for (const viewer of [admin, sales]) {
        const card = (await cardsOf(tx, { viewer })).find((c) => c.lead_id === id);
        expect(card).toMatchObject({ status: 'new', name: 'عميل المسار', phone: A });
        expect(card?.last_body).toBe('مرحبا');
      }
    });
  });

  test('a teacher or an assistant role sees nothing, even holding every key', async () => {
    await rolledBack(async (tx) => {
      const teacher = await userId(tx, USERS.teacher.email);
      const helper = await staffUser(tx, { tag: 'pipeline-helper', role: 'assistant' });
      await lead(tx, { phone: A });
      const keys = ['pipeline.read', 'pipeline.move', 'inbox.read', 'leads.read'];
      await holdRole(tx, { profile: helper, base: 'assistant', keys });
      await tx`insert into public.role_permissions (role_id, permission)
        select r.id, k from public.roles r, unnest(${keys}::text[]) k
        where r.is_system and r.key = 'teacher' on conflict do nothing`;
      expect(await cardsOf(tx, { viewer: teacher })).toEqual([]);
      expect(await cardsOf(tx, { viewer: helper })).toEqual([]);
    });
  });

  test('a sales role without pipeline.read sees nothing', async () => {
    await rolledBack(async (tx) => {
      const sales = await staffUser(tx, { tag: 'pipeline-noread', role: 'sales' });
      await lead(tx, { phone: A });
      await holdRole(tx, { profile: sales, base: 'sales', keys: ['inbox.read', 'leads.read'] });
      expect(await cardsOf(tx, { viewer: sales })).toEqual([]);
    });
  });

  test('without inbox.read: no number, no last message; without leads.read: no goal', async () => {
    await rolledBack(async (tx) => {
      const sales = await staffUser(tx, { tag: 'pipeline-bare', role: 'sales' });
      const id = await lead(tx, { phone: A, name: '' });
      await tx`update public.leads set qualification = '{"goal": "حفظ جزء عم"}'::jsonb
        where id = ${id}`;
      await tx`insert into public.messages (direction, phone_e164, body, line, status)
        values ('inbound', ${A}, 'سر', 'chat', 'delivered')`;
      await holdRole(tx, { profile: sales, base: 'sales', keys: ['pipeline.read'] });
      const card = (await cardsOf(tx, { viewer: sales })).find((c) => c.lead_id === id);
      expect(card).toMatchObject({ phone: null, last_body: null, goal: null, name: null });
      await tx`update public.leads set assigned_to = ${sales} where id = ${id}`;
      const owned = (await cardsOf(tx, { viewer: sales })).find((c) => c.lead_id === id);
      expect(owned?.goal).toBe('حفظ جزء عم');
    });
  });

  test('without inbox.read a name with seven digits or more comes back null', async () => {
    await rolledBack(async (tx) => {
      const sales = await staffUser(tx, { tag: 'pipeline-digits', role: 'sales' });
      const admin = await userId(tx, USERS.admin.email);
      await holdRole(tx, { profile: sales, base: 'sales', keys: ['pipeline.read'] });
      const names = ['+966500006101', '٠٥٠٠ ٠٠٦ ١٠٢', 'أحمد 0500006', 'عميل 123456'];
      const ids: string[] = [];
      for (const [i, name] of names.entries())
        ids.push(await lead(tx, { phone: `+96650000611${i}`, name }));
      const shown = async (viewer: string) => {
        const cards = await cardsOf(tx, { viewer, limit: 100 });
        return ids.map((id) => cards.find((c) => c.lead_id === id)?.name);
      };
      expect(await shown(sales)).toEqual([null, null, null, 'عميل 123456']);
      expect(await shown(admin)).toEqual(names);
    });
  });

  test('without inbox.read a family name made of digits is blanked too', async () => {
    await rolledBack(async (tx) => {
      const sales = await staffUser(tx, { tag: 'pipeline-family', role: 'sales' });
      await holdRole(tx, { profile: sales, base: 'sales', keys: ['pipeline.read'] });
      const id = await lead(tx, { phone: A, name: '' });
      const family = await guardian(tx, { phone: A, name: '0500006001' });
      await tx`update public.leads set converted_guardian_id = ${family} where id = ${id}`;
      const card = (await cardsOf(tx, { viewer: sales })).find((c) => c.lead_id === id);
      expect(card?.name).toBeNull();
    });
  });

  test('a lead on one of the academy own numbers is not on the board', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const id = await lead(tx, { phone: OWN });
      await tx`insert into public.wa_numbers (label, purpose, phone_number_id, display_phone_e164)
        values ('e2e pipeline own', 'chat', 'e2e-pipeline-own', ${OWN})`;
      expect((await cardsOf(tx, { viewer: admin })).map((c) => c.lead_id)).not.toContain(id);
    });
  });

  test('a lead whose chat nobody owns has no owner; an assigned chat names its owner', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const sales = await staffUser(tx, { tag: 'pipeline-owner', role: 'sales' });
      const id = await lead(tx, { phone: A });
      const before = (await cardsOf(tx, { viewer: admin })).find((c) => c.lead_id === id);
      expect(before?.owner_id).toBeNull();
      await tx`update public.conversations set assignee_id = ${sales}, assigned_at = now()
        where channel = 'whatsapp' and external_id = ${A}`;
      const after = (await cardsOf(tx, { viewer: admin })).find((c) => c.lead_id === id);
      expect(after?.owner_id).toBe(sales);
    });
  });
});
