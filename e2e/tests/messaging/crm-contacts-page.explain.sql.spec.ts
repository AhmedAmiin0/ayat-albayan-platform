import { expect, test } from '@playwright/test';
import { rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { loadContacts, planOf, runMs } from '../../support/messaging/crm-contacts/load';
import { newField, newTag } from '../../support/messaging/crm-contacts/rows';

// docs/77-crm-contacts-plan Task 2 (migrations 20261229000100, 150): over 5,000 contacts each
// filter of crm_contacts_page reads through its index, and a page answers well inside a request.
// crm_contacts_page is plpgsql (a Function Scan in its own plan), so each filter's inner query is
// explained as the function writes it. Ids come from the database and are inlined; the bound is
// generous on purpose (a shared CI runner). Rolled back; database only.

const BOUND_MS = 2000;

interface Load {
  admin: string;
  tag: string;
  field: string;
}

async function loaded(tx: Tx): Promise<Load> {
  const admin = await userId(tx, USERS.admin.email);
  const tag = await newTag(tx, 'e2e-contacts-load');
  const field = await newField(tx, 'e2e-contacts-load');
  await loadContacts(tx, { tag, field });
  return { admin, tag, field };
}

const PAGE_NULLS = 'null, null, null, null, null, null, null, null, null, null';

test.describe('crm_contacts_page over 5,000 contacts (20261229000150)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('each filter reads through its index', async () => {
    await rolledBack(async (tx) => {
      const w = await loaded(tx);
      await tx`set local enable_seqscan = off`;
      const tag = await planOf(tx, {
        label: 'tag filter',
        query: `select k.id from public.contacts k where k.emptied_at is null
          and exists (select 1 from public.contact_tags t
            where t.contact_id = k.id and t.tag_id = '${w.tag}')`,
      });
      expect(tag).toMatch(/contact_tags_(tag_idx|pkey)/);
      const name = await planOf(tx, {
        label: 'name search',
        query: `select k.id from public.contacts k
          where k.search_text like '%' || public.search_fold('E2E-LOAD-4321') || '%'`,
      });
      expect(name).toMatch(/contacts_search_trgm_idx/);
      const handle = await planOf(tx, {
        label: 'handle search',
        query: `select h.contact_id from public.contact_handles h where h.handle like '%load.432%'`,
      });
      expect(handle).toMatch(/contact_handles_trgm_idx/);
      const digits = await planOf(tx, {
        label: 'digits search',
        query: `select i.contact_id from public.contact_identities i
          where i.external_id like '%5000084321%'`,
      });
      expect(digits).toMatch(/contact_identities_external_trgm_idx/);
      const value = await planOf(tx, {
        label: 'field value',
        query: `select f.contact_id from public.contact_field_values f
          where f.field_id = '${w.field}' and f.value = 'v4301'`,
      });
      expect(value).toMatch(/contact_field_values_(filter_idx|pkey)/);
    });
  });

  test('a page, a tag page and a search page each answer within the bound', async () => {
    await rolledBack(async (tx) => {
      const w = await loaded(tx);
      const page = (args: string) =>
        `select * from public.crm_contacts_page('${w.admin}'::uuid, 'all', ${args}, 25)`;
      const plain = await runMs(tx, { label: 'first page', query: page(PAGE_NULLS) });
      const tagged = await runMs(tx, {
        label: 'tag page',
        query: page(`null, '${w.tag}'::uuid, ${PAGE_NULLS.slice('null, null, '.length)}`),
      });
      const searched = await runMs(tx, {
        label: 'search page',
        query: page(`'e2e-load-43', ${PAGE_NULLS.slice('null, '.length)}`),
      });
      expect(plain).toBeLessThan(BOUND_MS);
      expect(tagged).toBeLessThan(BOUND_MS);
      expect(searched).toBeLessThan(BOUND_MS);
      const [n] = await tx<{ n: number }[]>`select count(*)::int as n from public.crm_contacts_page(
        ${w.admin}::uuid, 'all', null, ${w.tag}::uuid, null, null, null, null, null, null, null,
        null, 100)`;
      expect(n?.n).toBe(100);
    });
  });
});
