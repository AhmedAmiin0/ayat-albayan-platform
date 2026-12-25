import { describe, expect, it } from 'vitest';
import { functionBody, migration } from '@/common/db/migration-text.test-util';

const apply = migration('20261229000170_contact_import_apply.sql');
const body = functionBody(apply.sql, 'crm_contacts_import_apply');
const flat = body.replace(/\s+/g, ' ');

describe('migration 20261229000170: import apply', () => {
  it('applies a row only while it is pending, under its row lock', () => {
    expect(body).toContain('for update;');
    expect(body).toContain("continue when v_state is distinct from 'pending';");
  });

  it('follows the duplicate rule', () => {
    expect(body).toContain("v_contact is not null and v_rule = 'skip'");
    expect(body).toContain("when v_rule = 'replace' then 'replaced' else 'completed'");
  });

  it('adds a note with no mention only on a chat, and sends nothing', () => {
    expect(body).toContain(
      'insert into public.conversation_notes (conversation_id, author_id, body)',
    );
    expect(flat).toContain("reason = case when v_conv is null then 'no_chat' end");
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
});

describe('migration 20261229000170: who a row is (review 2.7, 2.9, 2.10)', () => {
  it('matches a handle only for a row with no number or a holder with none, in row order', () => {
    expect(flat).toContain('with ordinality x (e, n)');
    expect(flat).toContain(
      'where v_phone is null or not exists (select 1 from public.contact_identities i ' +
        "where i.contact_id = hh.contact_id and i.channel = 'whatsapp') order by x.n limit 1;",
    );
  });

  it('skips a teacher-only match unless the importer is the admin, in match and apply', () => {
    expect(flat).toContain('if not v_admin and public.crm_contacts_import_teacher_only(');
    expect(flat).toContain("reason = 'teacher_only'");
    const match = functionBody(apply.flat, 'crm_contacts_import_match');
    expect(match).toContain('not me.admin and public.crm_contacts_import_teacher_only(');
    expect(match).toContain(
      'has_phone boolean, refused boolean, own_number boolean, has_owner boolean',
    );
  });

  it("refuses the academy's own numbers for every importer, before any lookup", () => {
    const match = functionBody(apply.flat, 'crm_contacts_import_match');
    expect(match).toContain('or exists (select 1 from public.wa_numbers w');
    expect(match).toContain('c.contact_id = f.contact_id and c.assignee_id is not null');
    const own = flat.indexOf("set state = 'invalid', reason = 'academy_number'");
    expect(own).toBeGreaterThan(flat.indexOf('continue when v_state is distinct from'));
    expect(own).toBeLessThan(flat.indexOf('select i.contact_id into v_contact'));
  });

  it("never looks a row up by its handle when its number is a teacher's", () => {
    expect(flat).toContain(
      'if v_contact is null and not exists (select 1 from public.teachers t ' +
        'where t.phone_e164 = v_phone) then select hh.contact_id into v_contact',
    );
  });

  it('gives a new number to a handle-only contact: lock, identity, chat, before the owner', () => {
    const lock = flat.indexOf('perform pg_advisory_xact_lock(850, hashtext(v_phone));');
    const identity = flat.indexOf('insert into public.contact_identities');
    const chat = flat.indexOf('perform public.crm_contact_chat_ensure(v_phone, null);');
    const owner = flat.indexOf('perform public.crm_contacts_assign(');
    const note = flat.indexOf('insert into public.conversation_notes');
    expect([lock, identity, chat, owner, note].every((at) => at > 0)).toBe(true);
    expect(lock < identity && identity < chat && chat < owner && owner < note).toBe(true);
  });
});

describe('migration 20261229000170: the finish (review 2.12)', () => {
  const finish = functionBody(apply.flat, 'crm_contacts_import_finish');

  it('takes the final status and counts the rows with no chat', () => {
    expect(finish).toContain("p_status not in ('finished', 'failed')");
    expect(finish).toContain('set status = p_status, totals = v_totals');
    expect(finish).toContain("'no_phone', count(*) filter (where r.reason = 'no_chat')");
  });

  it('counts the known people «skip» left apart, so the report counts them as existing', () => {
    expect(finish).toContain(
      "'exists', count(*) filter (where r.state = 'skipped' and r.reason = 'exists')",
    );
  });

  it('tells import_finished once per attempt', () => {
    expect(finish).toContain(
      "md5('contact-import:' || p_import || ':' || coalesce(v_started::text, ''))::uuid",
    );
  });
});

describe('migration 20261229000170: the import tags (review 2.15)', () => {
  const tags = functionBody(apply.flat, 'crm_contacts_import_tags');

  it('finds or makes each named tag, reads again after a conflict, brings an archived back', () => {
    expect(tags).toContain('on conflict do nothing;');
    expect(tags).toContain('set archived_at = null');
    expect(tags).toContain('join public.tags t on lower(btrim(t.name)) = lower(btrim(n));');
  });
});
