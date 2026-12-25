import { describe, expect, it } from 'vitest';
import { functionBody, migration } from '@/common/db/migration-text.test-util';

const tables = migration('20261230000130_pipeline_tables.sql');
const cards = migration('20261230000140_deal_cards.sql');
const writes = migration('20261230000150_deal_writes.sql');
const manage = migration('20261230000160_pipeline_manage.sql');
const flat = (body: string): string => body.replace(/\s+/g, ' ');

describe('migration 20261230000130: the three tables', () => {
  it('has RLS on, no policy, and nothing for anon or authenticated', () => {
    for (const t of ['pipelines', 'pipeline_stages', 'deals']) {
      expect(tables.flat).toContain(`alter table public.${t} enable row level security;`);
    }
    expect(tables.sql).not.toMatch(/create policy/);
    expect(tables.flat).toContain(
      'revoke all on public.pipelines, public.pipeline_stages, public.deals from anon, authenticated;',
    );
  });

  it('keeps a deal on a removed contact (set null) and its stage inside its pipeline', () => {
    expect(tables.flat).toContain('references public.contacts (id) on delete set null');
    expect(tables.flat).toContain(
      'foreign key (pipeline_id, stage_id) references public.pipeline_stages (pipeline_id, id)',
    );
  });

  it('holds no money and no won or lost', () => {
    expect(tables.sql).not.toMatch(/amount|price|value numeric|won|lost/);
  });

  it('puts no length check on names, so the later import fits', () => {
    expect(tables.sql).not.toMatch(/char_length/);
  });
});

describe('migrations 20261230000140 and 150: who sees and moves a deal', () => {
  const viewer = flat(functionBody(cards.sql, 'crm_pipeline_viewer'));

  it('asks for an admin or sales base role and the key, contacts.read for deals', () => {
    expect(viewer).toContain("v_base not in ('admin', 'sales')");
    expect(viewer).toContain('not public.crm_inbox_holds(v_role, p_key)');
    expect(viewer).toContain("not public.crm_inbox_holds(v_role, 'contacts.read')");
  });

  it('reads every name through crm_pipeline_name with the inbox.read answer', () => {
    expect(cards.sql).not.toContain('create or replace function public.crm_pipeline_name(');
    expect(cards.flat).toContain('public.crm_pipeline_name(k.display_name, v_read)');
  });

  it('create locks the live contact for share first and never the phone', () => {
    const create = flat(functionBody(writes.sql, 'crm_deal_create'));
    expect(create).toContain(
      'select 1 from public.contacts where id = p_contact and emptied_at is null for share',
    );
    expect(create).not.toMatch(/pg_advisory/);
  });

  it('move is a compare-and-set that never locks the contact', () => {
    const move = flat(functionBody(writes.sql, 'crm_deal_move'));
    expect(move).toContain(
      'update public.deals d set stage_id = p_to, stage_changed_at = now() ' +
        'where d.id = p_deal and d.stage_id = p_from and d.archived_at is null;',
    );
    expect(move).not.toMatch(/from public\.contacts[^;]*for (share|update)|pg_advisory/);
  });

  it('writes the audit row before the event in the same call', () => {
    const move = flat(functionBody(writes.sql, 'crm_deal_move'));
    const audit = move.indexOf('insert into public.audit_log');
    expect(audit).toBeGreaterThan(move.indexOf('update public.deals'));
    expect(move.indexOf('perform public.crm_deal_event(')).toBeGreaterThan(audit);
  });

  it('turns a failing broadcast into a warning and keeps the outbox row', () => {
    const event = flat(functionBody(writes.sql, 'crm_deal_event'));
    const outbox = event.indexOf("perform public.enqueue_domain_event('deal.stage_changed'");
    const send = event.indexOf("perform public.crm_pipeline_send('deal.stage_changed'");
    expect(outbox).toBeGreaterThan(-1);
    expect(send).toBeGreaterThan(outbox);
    expect(event.slice(send)).toContain('exception when others then raise warning');
  });
});

describe('migration 20261230000160: managing pipelines', () => {
  it('serialises every change under one lock', () => {
    for (const fn of ['crm_pipeline_save', 'crm_pipeline_archive', 'crm_stage_save',
      'crm_stage_archive', 'crm_pipeline_shift', 'crm_stage_shift']) {
      expect(flat(functionBody(manage.sql, fn))).toContain('pg_advisory_xact_lock(851, 0)');
    }
  });

  it('refuses a stage with open deals and the last usable pipeline on custom', () => {
    expect(manage.flat).toContain("'stage_not_empty'");
    expect(manage.flat).toContain("'pipeline_in_use'");
    expect(manage.flat).toContain("'pipeline_not_empty'");
  });
});
