import { expect, test } from '@playwright/test';
import { rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { contactIdOf, eventsOf, lead, newTag } from '../../support/messaging/crm-contacts/rows';

// docs/77-crm-contacts-plan «Global constraints» (migrations 20261229000100, 160): a tag is added
// once and contact.tag_added is told once per real add, deduped by contact, tag and the time it
// was added; a tag's name is unique ignoring case and surrounding spaces. Rolled back.

const PHONE = '+966500007962';

const tagOne = async (tx: Tx, input: { contact: string; tag: string; by: string }) => {
  const [r] = await tx<{ added: boolean }[]>`select public.crm_contacts_tag_one(
    ${input.contact}::uuid, ${input.tag}::uuid, ${input.by}::uuid) as added`;
  return r?.added;
};

/** The dedup id the function derives from the row's added_at. */
const expectedId = async (tx: Tx, input: { contact: string; tag: string }) => {
  const [r] = await tx<{ id: string }[]>`select md5('contact-tag:' || t.contact_id || ':'
      || t.tag_id || ':' || extract(epoch from t.added_at))::uuid as id
    from public.contact_tags t where t.contact_id = ${input.contact} and t.tag_id = ${input.tag}`;
  return r?.id;
};

test.describe('crm contacts tags (20261229000160)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a second add of the same tag returns false and tells nothing more', async () => {
    await rolledBack(async (tx) => {
      const by = await userId(tx, USERS.admin.email);
      await lead(tx, { phone: PHONE });
      const contact = await contactIdOf(tx, PHONE);
      const tag = await newTag(tx, 'e2e-contacts-tag-once');
      expect(await tagOne(tx, { contact, tag, by })).toBe(true);
      expect(await tagOne(tx, { contact, tag, by })).toBe(false);
      const told = await eventsOf(tx, {
        kind: 'contact.tag_added',
        payload: { contact_id: contact, tag_id: tag },
      });
      expect(told.map((e) => e.id)).toEqual([await expectedId(tx, { contact, tag })]);
      const [rows] = await tx<{ n: number }[]>`select count(*)::int as n
        from public.contact_tags where contact_id = ${contact} and tag_id = ${tag}`;
      expect(rows?.n).toBe(1);
    });
  });

  test('a tag removed and added again is told again, under a new dedup id', async () => {
    await rolledBack(async (tx) => {
      const by = await userId(tx, USERS.admin.email);
      await lead(tx, { phone: PHONE });
      const contact = await contactIdOf(tx, PHONE);
      const tag = await newTag(tx, 'e2e-contacts-tag-again');
      await tagOne(tx, { contact, tag, by });
      const payload = { contact_id: contact, tag_id: tag };
      const [first] = await eventsOf(tx, { kind: 'contact.tag_added', payload });
      // One transaction shares one now(), so both adds would carry the same time: the first is
      // given the id an add in an earlier transaction would have had.
      await tx`update public.domain_events set id = gen_random_uuid() where id = ${first?.id ?? null}`;
      const [removed] = await tx<{ ids: string[] }[]>`select coalesce(array_agg(x), '{}') as ids
        from public.crm_contacts_untag(${[contact]}::uuid[], ${tag}::uuid, ${by}::uuid) x`;
      expect(removed?.ids).toEqual([contact]);
      expect(await eventsOf(tx, { kind: 'contact.tag_removed', payload })).toHaveLength(1);
      expect(await tagOne(tx, { contact, tag, by })).toBe(true);
      const told = await eventsOf(tx, { kind: 'contact.tag_added', payload });
      expect(told).toHaveLength(2);
      expect(new Set(told.map((e) => e.id)).size).toBe(2);
      expect(told.map((e) => e.id)).toContain(await expectedId(tx, { contact, tag }));
    });
  });

  test('a tag name is unique ignoring case and surrounding spaces', async () => {
    await rolledBack(async (tx) => {
      await newTag(tx, 'e2e-contacts-foo');
      const again = tx.savepoint(
        (sp) => sp`insert into public.tags (name)
        values (' E2E-Contacts-Foo ')`,
      );
      await expect(again).rejects.toThrow(/tags_name_key/);
      const [n] = await tx<{ n: number }[]>`select count(*)::int as n from public.tags
        where lower(btrim(name)) = 'e2e-contacts-foo'`;
      expect(n?.n).toBe(1);
    });
  });
});
