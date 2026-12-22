import { expect, test } from '@playwright/test';
import { rolledBack, userId } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import {
  MERGED_PHONE,
  contactExists,
  identityGaps,
  merge,
  twoLeads,
} from '../../support/messaging/crm-contacts/merge';
import { contactIdOf, lead } from '../../support/messaging/crm-contacts/rows';
import { message } from '../../support/messaging/crm-inbox/rows';

// docs/77-crm-contacts-plan «Merging» (migrations 20261229000165, 180): the next message on the
// merged number keeps the person on the kept contact; parity does not count a recorded merge but
// still counts a real gap; a merge that lost its race, or names an emptied contact, finds nothing.
// Rolled back; database only, nothing is sent.

const GAP_PHONE = '+966500007961';

test.describe('crm contacts merge, afterwards (20261229000165, 180)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a new message on the merged number stays on the kept contact', async () => {
    await rolledBack(async (tx) => {
      const by = await userId(tx, USERS.admin.email);
      const p = await twoLeads(tx);
      await merge(tx, { kept: p.kept, merged: p.merged, by });
      await message(tx, { phone: MERGED_PHONE, direction: 'inbound' });
      expect(await contactIdOf(tx, MERGED_PHONE)).toBe(p.kept);
      const [held] = await tx<{ ids: string[] }[]>`select coalesce(array_agg(id), '{}') as ids
        from public.contacts where lead_id = ${p.mergedLead}`;
      expect(held?.ids).toEqual([]);
      const [m] = await tx<{ contact_id: string }[]>`select c.contact_id
        from public.messages m join public.conversations c on c.id = m.conversation_id
        where m.phone_e164 = ${MERGED_PHONE} order by m.created_at desc limit 1`;
      expect(m?.contact_id).toBe(p.kept);
    });
  });

  test('parity skips the recorded merge and still counts a real gap', async () => {
    await rolledBack(async (tx) => {
      const by = await userId(tx, USERS.admin.email);
      const p = await twoLeads(tx);
      const before = await identityGaps(tx);
      await merge(tx, { kept: p.kept, merged: p.merged, by });
      expect(await identityGaps(tx)).toBe(before);
      await message(tx, { phone: MERGED_PHONE, direction: 'inbound' });
      expect(await identityGaps(tx)).toBe(before);
      const gapLead = await lead(tx, { phone: GAP_PHONE, name: 'عميل بفجوة' });
      const own = await contactIdOf(tx, GAP_PHONE);
      const [other] = await tx<{ id: string }[]>`select public.crm_contacts_create(
        'جهة أخرى', null, ${by}::uuid, null) as id`;
      await tx`update public.contacts set lead_id = null where id = ${own}`;
      await tx`update public.contacts set lead_id = ${gapLead} where id = ${other?.id ?? null}`;
      expect(await identityGaps(tx)).toBe(before + 1);
    });
  });

  test('of two crossed merges the second finds its contact gone', async () => {
    await rolledBack(async (tx) => {
      const by = await userId(tx, USERS.admin.email);
      const p = await twoLeads(tx);
      expect(await merge(tx, { kept: p.kept, merged: p.merged, by })).toBe('merged');
      expect(await merge(tx, { kept: p.merged, merged: p.kept, by })).toBe('not_found');
      expect(await contactExists(tx, p.kept)).toBe(true);
      const [log] = await tx<{ n: number }[]>`select count(*)::int as n
        from public.contact_merges where kept_id = ${p.kept} or kept_id = ${p.merged}`;
      expect(log?.n).toBe(1);
    });
  });

  test('a merge naming an emptied contact finds nothing and changes nothing', async () => {
    await rolledBack(async (tx) => {
      const by = await userId(tx, USERS.admin.email);
      const p = await twoLeads(tx);
      await tx`update public.contacts set emptied_at = now() where id = ${p.merged}`;
      expect(await merge(tx, { kept: p.kept, merged: p.merged, by })).toBe('not_found');
      expect(await merge(tx, { kept: p.merged, merged: p.kept, by })).toBe('not_found');
      expect(await contactExists(tx, p.merged)).toBe(true);
      expect(await contactIdOf(tx, MERGED_PHONE)).toBe(p.merged);
    });
  });
});
