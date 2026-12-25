import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { migrationPath } from '@/common/db/repo-paths.test-util';

// Migrations 20270102000200 and 210 read as text; the rows behave on a real database in
// e2e/tests/messaging/crm-automation-runs.sql.spec.ts.
const read = (file: string) => {
  const raw = readFileSync(migrationPath(file), 'utf8');
  return { raw, sql: raw.replace(/--.*$/gm, '') };
};
const kind = read('20270102000200_automation_push_kind.sql');
const tables = read('20270102000210_automation_tables.sql');

describe('migration 20270102000200: the push kind, alone', () => {
  it('adds automation_stopped and nothing else', () => {
    expect(kind.sql).toContain(
      "alter type public.push_kind add value if not exists 'automation_stopped';",
    );
    expect(kind.sql.match(/;/g)).toHaveLength(2);
    expect(kind.raw).toContain('MANUAL ROLLBACK');
  });
});

describe('migration 20270102000210: the automation tables', () => {
  it('has a lock timeout and a manual rollback', () => {
    expect(tables.sql).toContain("set local lock_timeout = '5s';");
    expect(tables.raw).toContain('MANUAL ROLLBACK');
  });

  it('keeps a published version frozen', () => {
    expect(tables.sql).toMatch(
      /create trigger crm_automation_versions_frozen\s+before update or delete on public\.crm_automation_versions/,
    );
  });

  it('allows one run per event key, one open run and one «once» run per contact', () => {
    expect(tables.sql).toContain('unique (automation_id, event_key)');
    expect(tables.sql).toMatch(
      /crm_automation_runs_open_uidx\s+on public\.crm_automation_runs \(automation_id, contact_id\)\s+where state in \('waiting', 'working'\)/,
    );
    expect(tables.sql).toMatch(/\(automation_id, contact_id\)\s+where once and not is_test/);
    expect(tables.sql).toContain('primary key (run_id, step_key)');
  });

  it('keeps depth between 1 and 3 and a run without a contact FK', () => {
    expect(tables.sql).toContain('depth int not null default 1 check (depth between 1 and 3)');
    expect(tables.sql).toContain('contact_id uuid not null,');
  });

  it('marks who added a tag, with constant defaults', () => {
    expect(tables.sql).toContain("add column if not exists via text not null default 'person'");
    expect(tables.sql).toContain("check (via in ('person', 'import', 'automation'))");
  });

  it('turns RLS on and grants nothing to signed-in users', () => {
    for (const t of ['crm_automations', 'crm_automation_versions', 'crm_automation_runs']) {
      expect(tables.sql).toContain(`alter table public.${t} enable row level security;`);
    }
    expect(tables.sql).toMatch(/revoke all on table[^;]+from anon, authenticated;/);
    expect(tables.sql).not.toMatch(/create policy/);
  });
});
