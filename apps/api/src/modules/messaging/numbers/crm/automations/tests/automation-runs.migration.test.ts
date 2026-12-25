import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { migrationPath } from '@/common/db/repo-paths.test-util';

// Migrations 20270102000230 and 240 read as text; claims, races, ends and the trigger run on a
// real database in e2e/tests/messaging/crm-automation-runs.sql.spec.ts.
const read = (file: string) => {
  const raw = readFileSync(migrationPath(file), 'utf8');
  return { raw, sql: raw.replace(/--.*$/gm, '') };
};
const runs = read('20270102000230_automation_runs.sql');
const received = read('20270102000240_message_received.sql');

describe('migration 20270102000230: running the steps', () => {
  it('claims with skip locked, a 2-minute lease and a new version', () => {
    expect(runs.sql).toContain('for update skip locked');
    expect(runs.sql).toContain("lease_until = now() + interval '2 minutes'");
    expect(runs.sql).toMatch(/version = r\.version \+ 1/);
  });

  it('advances only the version it claimed, and notes a step once', () => {
    expect(runs.sql).toContain(
      "where r.id = p_run and r.version = p_version and r.state = 'working';",
    );
    expect(runs.sql).toContain('on conflict (run_id, step_key) do nothing;');
  });

  it('locks an automation row for no key update, so a run insert never waits on it', () => {
    expect(runs.sql).not.toMatch(/crm_automations a[^;]*for update/);
    expect(runs.sql.match(/for no key update/g)).toHaveLength(2);
  });

  it('assigns only after the advance won, in one transaction', () => {
    const at = runs.sql.indexOf('function public.crm_automation_assign(');
    const body = runs.sql.slice(at, runs.sql.indexOf('end $$;', at));
    expect(body.indexOf('crm_automation_advance')).toBeLessThan(body.indexOf('crm_inbox_assign'));
  });

  it('leaves behind the run a merge just ended', () => {
    expect(runs.sql).toContain("m.end_reason is distinct from 'merged'");
  });

  it('locks runs in id order when it ends them', () => {
    expect(runs.sql).toMatch(/order by r\.id\s+for update/);
  });

  it('checks the right again in every editor write', () => {
    for (const fn of ['create', 'save', 'publish', 'set', 'test']) {
      const at = runs.sql.indexOf(`function public.crm_automation_${fn}(`);
      expect(runs.sql.slice(at, at + 600)).toContain('crm_automation_assert_may(p_actor)');
    }
  });

  it('never lets a teacher-based role manage an automation, whatever its keys', () => {
    expect(runs.sql).toContain(
      "s.base <> 'teacher' and public.crm_inbox_holds(s.role_id, 'automation.manage')",
    );
  });

  it('grants every function to the service role alone', () => {
    const made = runs.sql.match(/create or replace function public\.(\w+)/g) ?? [];
    const revoked = runs.sql.match(/revoke all on function public\.(\w+)/g) ?? [];
    expect(revoked).toHaveLength(made.length);
  });
});

describe('migration 20270102000240: message.received', () => {
  it('fires after an inbound insert only', () => {
    expect(received.sql).toMatch(
      /create trigger messages_received_event after insert on public\.messages\s+for each row when \(new\.direction = 'inbound'\)/,
    );
  });

  it('turns any error into a warning and returns at once while no reader is on', () => {
    expect(received.sql).toContain('exception when others then');
    expect(received.sql).toContain('raise warning');
    expect(received.sql).toContain('not (public.crm_automations_on() or public.crm_api_on())');
    expect(received.sql).toContain('public.quiet_import()');
    expect(received.sql).toContain('public.message_is_reaction(new.interactive_payload)');
  });

  it('locks nothing and writes only the outbox row, with a valid id', () => {
    expect(received.sql).not.toMatch(/for (update|share)|\bupdate public\.|\binsert into/);
    expect(received.sql).toContain("public.domain_event_id('message.received:' || new.id)");
  });
});
