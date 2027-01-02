import { describe, expect, it } from 'vitest';
import { functionBody, migration } from '@/common/db/migration-text.test-util';

const writes = migration('20261229000160_contact_writes.sql');
const merge = migration('20261229000165_contact_merge.sql');
const apply = migration('20261229000170_contact_import_apply.sql');
const OFFICIAL = /(insert into|update|delete from) public\.(guardians|students|teachers|leads)\b/;

describe('migration 20261229000160: the writes', () => {
  it('tells contact.tag_added only for a row really added, with a dedup key', () => {
    const body = functionBody(writes.sql, 'crm_contacts_tag_one');
    expect(body).toContain('on conflict (contact_id, tag_id) do nothing');
    expect(body).toContain('if v_at is null then\n    return false;');
    expect(body).toContain("md5('contact-tag:' || p_contact || ':' || p_tag");
  });

  it('assigns chats, never the lead owner', () => {
    const body = functionBody(writes.sql, 'crm_contacts_assign');
    expect(body).toContain('update public.conversations c');
    expect(writes.sql).not.toContain('assigned_to');
  });

  it('a claim skips a contact when any of its chats has another owner', () => {
    const body = functionBody(writes.sql, 'crm_contacts_assign');
    expect(body).toContain(
      'not p_only_unassigned or not exists (select 1 from public.conversations o',
    );
    expect(body).toContain('o.assignee_id is distinct from p_assignee');
    expect(body).not.toContain('or c.assignee_id is null');
  });

  it("a claim first locks the contacts' chats in the summaries' phone order, no key update", () => {
    const body = functionBody(writes.flat, 'crm_contacts_assign');
    const lock =
      'if p_only_unassigned then perform 1 from public.conversations c ' +
      "where c.contact_id = any (coalesce(p_contacts, '{}')) " +
      'order by hashtext(c.external_id), c.external_id for no key update; end if;';
    expect(body).toContain(lock);
    expect(body.indexOf(lock)).toBeLessThan(body.indexOf('update public.conversations c'));
  });

  it('creates with its handles in one transaction; the old four arguments still call it', () => {
    expect(writes.flat).toContain("p_assignee uuid, p_handles jsonb default '[]'::jsonb");
    const body = functionBody(writes.sql, 'crm_contacts_create');
    expect(body).toContain('insert into public.contact_handles (contact_id, channel, handle)');
    expect(body).not.toContain('on conflict');
    expect(writes.sql).toContain('crm_contacts_create(text, text, uuid, uuid, jsonb)');
  });

  it('keeps a typed name only while no official record names the person', () => {
    expect(functionBody(writes.sql, 'crm_contacts_rename')).toContain(
      'public.crm_contacts_official_name(c.id) is null',
    );
  });

  it('never writes an official record', () => {
    for (const m of [writes, merge, apply]) expect(m.sql).not.toMatch(OFFICIAL);
  });
});

describe('migration 20261229000165: merging', () => {
  const body = functionBody(merge.sql, 'crm_contacts_merge');

  it('locks both rows in id order', () => {
    expect(merge.flat).toContain('order by c.id for update');
  });

  it("takes both contacts' per-phone locks, in order, after the same check and before the rows", () => {
    expect(body).toContain('order by hashtext(d.x), d.x');
    const lock = body.indexOf('perform pg_advisory_xact_lock(850, hashtext(v_phone));');
    expect(lock).toBeGreaterThan(body.indexOf("return 'same';"));
    expect(lock).toBeLessThan(body.indexOf('for update'));
  });

  it('refuses two guardians and two teachers', () => {
    expect(body).toContain("return 'two_guardians';");
    expect(body).toContain("return 'two_teachers';");
  });

  it('records the merge before removing the merged row', () => {
    expect(body.indexOf('insert into public.contact_merges')).toBeLessThan(
      body.indexOf('delete from public.contacts c where c.id = p_merged'),
    );
    expect(body).toContain("'identities', coalesce(");
  });

  it('keeps the kept lead link and moves only what it lacks', () => {
    expect(body).toContain('lead_id = coalesce(c.lead_id, m.lead_id)');
  });
});
