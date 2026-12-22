import { describe, expect, it } from 'vitest';
import { functionBody, migration } from './contact-migrations.test-util';

const phase1 = migration('20261222000110_crm_conversation_ensure.sql');
const ensure = migration('20261229000120_contact_ensure.sql');
const backfill = migration('20261229000130_contact_backfill.sql');
const status = migration('20261229000140_contact_status_follow.sql');
const phase2 = migration('20261227000110_inbox_status.sql');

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
    expect(ensure.sql).toContain('perform public.crm_contact_absorb(v_was, v_contact);');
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
    expect(body).not.toMatch(/do update set[^;]*status/);
  });

  it('follows leads and guardian numbers without ever aborting their write', () => {
    expect(backfill.flat).toContain(
      'create trigger leads_crm_contact after insert or update of phone_e164 on public.leads',
    );
    expect(backfill.flat).toContain(
      'after insert or update of phone_e164 on public.guardian_phones',
    );
    expect(backfill.sql).toContain(
      "exception when others then\n  raise warning 'crm_contacts_record_follow",
    );
  });

  it('backfills in batches until none is left', () => {
    expect(backfill.sql).toContain('v_rows := public.crm_contacts_backfill(200);');
    expect(backfill.sql).toContain('exit when v_rows = 0;');
  });

  it('sends nothing and makes no lead or family', () => {
    expect(backfill.sql).not.toMatch(/insert into public\.(leads|guardians|students|messages)/);
  });
});

describe('migration 20261229000140: the first staff message opens a message-less chat', () => {
  it('keeps every phase 2 rule', () => {
    const now = lines(functionBody(status.sql, 'crm_inbox_status_follow'));
    for (const line of lines(functionBody(phase2.sql, 'crm_inbox_status_follow')))
      expect(now).toContain(line);
  });

  it('opens it only on a staff message with no earlier message', () => {
    expect(status.flat).toContain(
      "where c.id = new.conversation_id and c.status <> 'open' and new.created_by is not null",
    );
    expect(status.flat).toContain(
      'where m.conversation_id = new.conversation_id and m.id <> new.id',
    );
  });
});
