import { describe, expect, it } from 'vitest';
import { functionBody, migration } from '@/common/db/migration-text.test-util';

const { sql, flat } = migration('20261230000110_lead_status_event.sql');
const event = functionBody(sql, 'crm_pipeline_lead_event');
const send = functionBody(sql, 'crm_pipeline_send');

describe('migration 20261230000110 (lead.status_changed)', () => {
  it('fires on insert and on an update of status, the no-change test inside the function', () => {
    expect(flat).toContain(
      'create trigger leads_pipeline_event after insert or update of status on public.leads ' +
        'for each row execute function public.crm_pipeline_lead_event();',
    );
    expect(flat).not.toMatch(/leads_pipeline_event[^;]*\bwhen\b/);
    expect(event).toContain("tg_op = 'UPDATE' and new.status is not distinct from old.status");
  });

  it('reads the switch inside the guarded block, so a failure never stops a write', () => {
    const on = event.indexOf('if not public.crm_pipeline_on() then');
    const guarded = event.indexOf('begin\n    if not public.crm_pipeline_on()');
    expect(on).toBeGreaterThan(0);
    expect(guarded).toBeGreaterThan(0);
    expect(event.indexOf('exception when others')).toBeGreaterThan(on);
  });

  it('has two guarded blocks: the outbox first, then the broadcast', () => {
    expect(event.match(/exception when others then/g)?.length).toBe(2);
    const outbox = event.indexOf("enqueue_domain_event('lead.status_changed'");
    const broadcast = event.indexOf("crm_pipeline_send('lead.status_changed'");
    expect(outbox).toBeGreaterThan(0);
    expect(broadcast).toBeGreaterThan(outbox);
  });

  it('broadcasts as crm_inbox_tell does, without calling it', () => {
    expect(send).toContain("to_regprocedure('realtime.send(jsonb,text,text,boolean)')");
    expect(send).toContain("'crm_inbox_changed', 'inbox:staff', true");
    expect(sql).not.toContain('crm_inbox_tell(');
  });

  it('takes no phone lock and writes no contact, chat or message', () => {
    expect(event).not.toMatch(/pg_advisory|for update/);
    expect(event).not.toMatch(/\b(insert into|update) public\.(contacts|conversations|messages)/);
  });

  it('carries ids and enums only', () => {
    expect(event).toContain(
      "jsonb_build_object('lead_id', new.id,\n      'from', case when tg_op = 'UPDATE' then old.status end, 'to', new.status)",
    );
  });
});
