import { describe, expect, it } from 'vitest';
import { functionBody, migration } from '@/common/db/migration-text.test-util';

const phase1 = migration('20261222000110_crm_conversation_ensure.sql');
const ensure = migration('20261229000120_contact_ensure.sql');
const backfill = migration('20261229000130_contact_backfill.sql');
const backfillRun = migration('20261229000135_contact_backfill_run.sql');

const lines = (body: string): string[] =>
  body
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

describe('migration 20261229000120: contacts follow the person', () => {
  it('keeps every line of the phase 1 crm_contact_ensure', () => {
    const now = lines(functionBody(ensure.sql, 'crm_contact_ensure'));
    for (const line of lines(functionBody(phase1.sql, 'crm_contact_ensure')))
      expect(now).toContain(line);
  });

  it('hands an emptied contact to the new one once the identity moved', () => {
    expect(ensure.sql).toContain('if v_was is distinct from v_contact then');
    expect(ensure.sql).toContain('v_absorbed := public.crm_contact_absorb(v_was, v_contact);');
  });

  it("never takes another family's or teacher's contact for a new guardian or teacher", () => {
    const body = ensure.flat;
    expect(body).toContain('k.guardian_id is not null and c.guardian_id <> k.guardian_id');
    expect(body).toContain('k.guardian_id is null and k.teacher_id is not null');
    expect(body).toContain('c.teacher_id <> k.teacher_id))) then v_contact := null;');
  });

  it("merges a merged person's other contact into the family, warning on failure", () => {
    const body = functionBody(ensure.sql, 'crm_contact_ensure');
    expect(body).toContain(
      'exists (select 1 from public.contact_merges x where x.kept_id = v_was)',
    );
    expect(body).toContain('perform public.crm_contacts_merge(v_contact, v_was, null);');
    expect(body).toContain("exception when others then\n      raise warning 'crm_contact_ensure");
  });

  it('absorbs only a contact that holds no identity and no link', () => {
    const body = functionBody(ensure.sql, 'crm_contact_absorb');
    expect(body).toContain('from public.contact_identities i where i.contact_id = p_old');
    expect(body).toContain('c.lead_id is not null or c.guardian_id is not null');
  });

  it('moves tags (union), values (receiver wins), handles, chats and merge history', () => {
    const body = functionBody(ensure.sql, 'crm_contact_absorb');
    for (const t of ['contact_tags', 'contact_field_values'])
      expect(body).toMatch(new RegExp(`update public\\.${t} \\w set contact_id = p_new`));
    expect(body).toContain('update public.contact_handles h set contact_id = p_new');
    expect(body).toContain('update public.conversations c set contact_id = p_new');
    expect(body).toContain('update public.contact_merges m set kept_id = p_new');
    expect(body).toContain('set emptied_at = now()');
    expect(body).not.toMatch(/delete from/);
  });

  it('never aborts the message path', () => {
    expect(functionBody(ensure.sql, 'crm_contact_absorb')).toContain(
      "exception when others then\n  raise warning 'crm_contact_absorb",
    );
  });
});

describe('migration 20261229000130: everyone has a contact', () => {
  it('makes a chat row closed, unassigned unless chosen, under the per-phone lock', () => {
    const body = functionBody(backfill.sql, 'crm_contact_chat_ensure');
    expect(body).toContain('pg_advisory_xact_lock(850, hashtext(p_phone))');
    expect(body).toContain("values ('whatsapp', p_phone, v_contact, 'closed', p_assignee,");
    expect(body).not.toMatch(/do update set/);
  });

  it('locks no chat row when nothing changes', () => {
    const body = functionBody(backfill.flat, 'crm_contact_chat_ensure');
    expect(body).toContain('on conflict (channel, external_id) do nothing returning id into v_id;');
    expect(body).toContain('and c.contact_id is distinct from v_contact;');
  });

  it('follows leads and guardian numbers without ever aborting their write', () => {
    expect(backfill.flat).toContain(
      'create trigger leads_crm_contact after insert or update of phone_e164 on public.leads',
    );
    expect(backfill.flat).toContain(
      'after insert or update of phone_e164, guardian_id, student_id on public.guardian_phones',
    );
    expect(backfill.sql).toContain(
      "exception when others then\n  raise warning 'crm_contacts_record_follow",
    );
  });

  it('creates the guardian_phones trigger before the leads one', () => {
    expect(backfill.flat.indexOf('create trigger guardian_phones_crm_contact')).toBeLessThan(
      backfill.flat.indexOf('create trigger leads_crm_contact'),
    );
  });

  it('follows a family number that changes hands, read through to_jsonb', () => {
    expect(functionBody(backfill.flat, 'crm_contacts_record_follow')).toContain(
      "and to_jsonb(new) -> 'guardian_id' is not distinct from to_jsonb(old) -> 'guardian_id'",
    );
  });

  it('runs the backfill apart, in batches, at most 2,000 numbers, and says what is left', () => {
    expect(backfill.sql).not.toMatch(/do \$\$/);
    expect(backfillRun.sql).toContain("set local lock_timeout = '5s';");
    expect(backfillRun.sql).toContain('public.crm_contacts_backfill(least(200, 2000 - v_done))');
    expect(backfillRun.sql).toContain('exit when v_rows = 0 or v_done >= 2000;');
    expect(backfillRun.flat).toContain("raise warning 'crm contacts backfill:");
  });

  it('sends nothing and makes no lead or family', () => {
    expect(backfill.sql).not.toMatch(/insert into public\.(leads|guardians|students|messages)/);
  });
});
