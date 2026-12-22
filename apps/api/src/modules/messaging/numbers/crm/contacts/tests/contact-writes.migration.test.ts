import { describe, expect, it } from 'vitest';
import { functionBody, migration } from './contact-migrations.test-util';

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
    expect(body).toContain('order by i.external_id');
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

describe('migration 20261229000170: import apply', () => {
  const body = functionBody(apply.sql, 'crm_contacts_import_apply');

  it('applies a row only while it is pending, under its row lock', () => {
    expect(body).toContain('for update;');
    expect(body).toContain("continue when v_state is distinct from 'pending';");
  });

  it('follows the duplicate rule', () => {
    expect(body).toContain("v_contact is not null and v_rule = 'skip'");
    expect(body).toContain("when v_rule = 'replace' then 'replaced' else 'completed'");
  });

  it('adds a note with no mention, and sends nothing', () => {
    expect(body).toContain(
      'insert into public.conversation_notes (conversation_id, author_id, body)',
    );
    expect(apply.sql).not.toMatch(/push_notifications|insert into public\.messages|outbound/);
  });

  it('tells no per-row contact.updated, and keeps contact.tag_added', () => {
    expect(body).toContain("perform set_config('crm_contacts.quiet_updates', 'on', true);");
    expect(body).toContain('perform public.crm_contacts_tag_one(');
    const tell = functionBody(
      migration('20261229000120_contact_ensure.sql').flat,
      'crm_contacts_tell',
    );
    expect(tell).toContain(
      "if p_kind = 'contact.updated' and current_setting('crm_contacts.quiet_updates', true) = 'on'",
    );
  });

  it('tells import_finished once per import', () => {
    expect(apply.sql).toContain("md5('contact-import:' || p_import)::uuid");
  });
});
