import { describe, expect, it } from 'vitest';
import { functionBody, migration } from '@/common/db/migration-text.test-util';

const { sql } = migration('20261230000100_pipeline_cards.sql');
const flat = (name: string): string => functionBody(sql, name).replace(/\s+/g, ' ');
const cards = flat('crm_pipeline_cards');
const trials = flat('crm_pipeline_trials');

describe('migration 20261230000100 (the board read)', () => {
  it('reads the switch once, false unless it is the boolean true', () => {
    const on = flat('crm_pipeline_on');
    expect(on).toContain("s.key = 'crm_pipeline_enabled'");
    expect(on).toContain('), false)');
  });

  it('answers nothing without pipeline.read on an admin or sales base role', () => {
    for (const body of [cards, trials]) {
      expect(body).toContain('public.crm_inbox_scope(p_viewer, null)');
      expect(body).toContain("v_base not in ('admin', 'sales')");
      expect(body).toContain("public.crm_inbox_holds(v_role, 'pipeline.read')");
    }
  });

  it('hides the number and the last message without inbox.read, the goal without the right', () => {
    expect(cards).toContain('case when v_read then l.phone_e164::text end as phone');
    expect(cards).toContain('case when v_read then ts.last_body end');
    expect(cards).toContain("v_goal := public.crm_inbox_holds(v_role, 'leads.read')");
    expect(cards).toContain('when v_goal or l.assigned_to = p_viewer');
  });

  it('blanks a name with seven digits or more without inbox.read, Arabic digits included', () => {
    const name = flat('crm_pipeline_name');
    expect(name).toContain("regexp_replace(coalesce(p_name, ''), '[^0-9٠-٩۰-۹]', '', 'g'))");
    expect(name).toContain('p_read or');
    expect(name).toContain(') < 7');
    expect(name).toContain("then nullif(pg_catalog.btrim(p_name), '') end");
    expect(name).not.toContain('pg_catalog.nullif');
    expect(cards).toContain(
      'coalesce(public.crm_pipeline_name(l.name, v_read), public.crm_pipeline_name(g.name, v_read))',
    );
    expect(cards).not.toContain('coalesce(nullif(btrim(l.name)');
  });

  it('reads only the asked stage on a list page, and needs both parts of a cursor', () => {
    expect(cards).toContain('and (p_stage is null or l.status = p_stage)');
    expect(cards).toContain('if (p_after_at is null) <> (p_after_id is null) then raise exception');
  });

  it('leaves out the academy own numbers inside the read, and reads one lead on demand', () => {
    expect(cards).toContain(
      'not exists (select 1 from public.wa_numbers w where w.display_phone_e164 = l.phone_e164::text)',
    );
    expect(cards).toContain('(p_lead is null or l.id = p_lead)');
  });

  it('takes the owner of the latest chat in phase 3 order, else the chat on the own number', () => {
    expect(cards).toContain(
      'order by cs.last_message_at desc nulls last, cv.created_at desc, cv.id desc limit 1',
    );
    expect(cards).toContain('ci.contact_id is null and cv.channel');
  });

  it('counts each stage in the same query as its rows and pages by last_at, id', () => {
    expect(cards).toContain('count(*) over (partition by o.status)');
    expect(cards).toContain('(x.last_at, x.id) < (p_after_at, p_after_id)');
  });

  it('reads trial-shaped lessons only and skips converted leads', () => {
    expect(trials).toContain("r.package = 'trial'");
    expect(trials).toContain('ls_l.rule_id is null and not ls_l.instant');
    expect(trials).toContain('ls_l.makeup_of_id is null and not ls.chargeable');
    expect(trials).toContain("l.status <> 'converted'");
  });

  it('finds the family through the guardian, else the guardian phones, never the lead link', () => {
    expect(trials).toContain('coalesce(l.converted_guardian_id');
    expect(sql).not.toContain('created_from_lead_id');
  });
});
