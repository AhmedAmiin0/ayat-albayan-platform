import { describe, expect, it } from 'vitest';
import { functionBody, migration } from '@/common/db/migration-text.test-util';

const ensure = migration('20261229000120_contact_ensure.sql');
const merged = migration('20261229000165_contact_merge.sql');
const deals = migration('20261230000170_contact_deals.sql');

const lines = (body: string): string[] =>
  body
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
const flat = (body: string): string => body.replace(/\s+/g, ' ');

const merge = functionBody(deals.sql, 'crm_contacts_merge');
const absorb = functionBody(deals.sql, 'crm_contact_absorb');

describe('migration 20261230000170: deals follow an emptied contact', () => {
  it('keeps every line of the phase 3 crm_contacts_merge', () => {
    const now = lines(merge);
    for (const line of lines(functionBody(merged.sql, 'crm_contacts_merge')))
      expect(now).toContain(line);
  });

  it('keeps every line of the phase 3 crm_contact_absorb', () => {
    const now = lines(absorb);
    for (const line of lines(functionBody(ensure.sql, 'crm_contact_absorb')))
      expect(now).toContain(line);
  });

  it('replaces only those two functions and leaves crm_contact_ensure alone', () => {
    const names = [...deals.sql.matchAll(/create or replace function public\.(\w+)\(/g)];
    expect(names.map((m) => m[1])).toEqual(['crm_contacts_merge', 'crm_contact_absorb']);
  });

  it('merge: moves the deals after both contacts are locked and before the delete', () => {
    const body = flat(merge);
    const locked = body.indexOf('order by c.id for update');
    const moved = body.indexOf(
      'update public.deals d set contact_id = p_kept where d.contact_id = p_merged;',
    );
    expect(locked).toBeGreaterThan(body.indexOf('pg_advisory_xact_lock(850, hashtext(v_phone))'));
    expect(moved).toBeGreaterThan(locked);
    expect(moved).toBeLessThan(body.indexOf('delete from public.contacts c where c.id = p_merged;'));
  });

  it('merge: lists the moved deals in the snapshot', () => {
    expect(flat(merge)).toContain(
      "'deals', coalesce((select jsonb_agg(d.id order by d.id) from public.deals d " +
        "where d.contact_id = p_merged), '[]')",
    );
  });

  it('absorb: moves the deals after emptied_at, inside its one exception block', () => {
    const body = flat(absorb);
    const emptied = body.indexOf('update public.contacts c set emptied_at = now()');
    const moved = body.indexOf(
      'update public.deals d set contact_id = p_new where d.contact_id = p_old;',
    );
    expect(moved).toBeGreaterThan(emptied);
    expect(moved).toBeLessThan(body.indexOf('exception when others then'));
    expect(body.match(/exception when others/g)).toHaveLength(1);
  });

  it('absorb: never writes a merge row (crm_contact_ensure would auto-merge it later)', () => {
    expect(absorb).not.toContain('insert into public.contact_merges');
  });
});
