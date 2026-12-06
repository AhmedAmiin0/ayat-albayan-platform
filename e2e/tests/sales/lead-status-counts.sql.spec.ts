import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../support/core/rls';

// lead_status_counts (migration 20261206000100, docs/65 UX-10): the status tabs' counts follow the
// toolbar's filters. Every probe searches a name no seeded lead carries, so only its rows count.

const NAME = 'Countprobe';
const LEADS = [
  { phone: '+966511100401', status: 'new', source: 'facebook_ad' },
  { phone: '+966511100402', status: 'new', source: 'referral' },
  { phone: '+966511100403', status: 'contacted', source: 'referral' },
] as const;

interface Filters {
  source?: string;
  assignee?: string;
  unassigned?: boolean;
  phone?: string;
  name?: string;
  exclude?: string[];
}

async function seed(tx: Tx) {
  const rows = LEADS.map((l) => ({
    phone_e164: l.phone,
    name: `${NAME} ${l.phone.slice(-1)}`,
    status: l.status,
    source: l.source,
  }));
  await tx`insert into public.leads ${tx(rows)}`;
}

const NO_FILTER = {
  source: null,
  assignee: null,
  unassigned: false,
  phone: null,
  name: null,
  exclude: null,
};

async function counts(tx: Tx, filters: Filters) {
  const f = { ...NO_FILTER, ...filters };
  const rows = await tx<{ status: string; n: string }[]>`
    select status::text, n::text from public.lead_status_counts(
      ${f.source}::public.lead_source, ${f.assignee}::uuid,
      ${f.unassigned}, ${f.phone}, ${f.name}, ${f.exclude}::text[])
    order by status`;
  return Object.fromEntries(rows.map((r) => [r.status, Number(r.n)]));
}

test.describe('lead counts per status (20261206000100)', () => {
  test.beforeEach(() => {
    test.skip(test.info().project.name !== 'desktop', 'database only: one run');
  });

  test('counts each status under a name search, case-insensitive', async () => {
    await rolledBack(async (tx) => {
      await seed(tx);
      expect(await counts(tx, { name: 'countPROBE' })).toEqual({ new: 2, contacted: 1 });
    });
  });

  test('narrows by source and leaves out an excluded phone', async () => {
    await rolledBack(async (tx) => {
      await seed(tx);
      expect(await counts(tx, { name: NAME, source: 'referral' })).toEqual({
        new: 1,
        contacted: 1,
      });
      expect(await counts(tx, { name: NAME, exclude: ['+966511100403'] })).toEqual({ new: 2 });
    });
  });

  test('matches phone digits and keeps the assignee filters', async () => {
    await rolledBack(async (tx) => {
      await seed(tx);
      expect(await counts(tx, { phone: '51110040', unassigned: true })).toEqual({
        new: 2,
        contacted: 1,
      });
      const nobody = '00000000-0000-4000-8000-000000000000';
      expect(await counts(tx, { name: NAME, assignee: nobody })).toEqual({});
    });
  });

  test('takes a search term literally', async () => {
    await rolledBack(async (tx) => {
      await seed(tx);
      expect(await counts(tx, { name: 'Count%' })).toEqual({});
    });
  });
});
