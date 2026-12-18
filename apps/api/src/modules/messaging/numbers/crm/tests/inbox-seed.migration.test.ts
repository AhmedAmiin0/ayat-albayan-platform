import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { migrationPath } from '@/common/db/repo-paths.test-util';

// Migration 20261224000120 read as text; run twice on a real database in
// e2e/tests/messaging/crm-inbox-seed.sql.spec.ts.
const raw = readFileSync(migrationPath('20261224000120_inbox_seed.sql'), 'utf8');
const sql = raw.replace(/--.*$/gm, '');

describe('migration 20261224000120: the first switch-on state', () => {
  it('has a lock timeout and a manual rollback, and deletes nothing', () => {
    expect(sql).toContain("set local lock_timeout = '5s';");
    expect(raw).toContain('MANUAL ROLLBACK');
    expect(sql).not.toMatch(/\bdelete from\b|\bdrop\b/);
  });

  it("fills the assignee only where none is set, from the lead's owner", () => {
    expect(sql).toContain('set assignee_id = o.owner, assigned_at = now()');
    expect(sql).toContain('and c.assignee_id is null and c.assigned_at is null');
    expect(sql).toContain('join public.leads l on l.id = k.lead_id');
    expect(sql).toContain('l.assigned_to');
  });

  it('changes the status only of rows still at the default open state', () => {
    expect(sql).toContain(
      "and c.status = 'open' and c.closed_at is null and c.snoozed_until is null",
    );
  });

  it('derives pending, open within 7 days, else closed at the last message', () => {
    expect(sql).toContain("when s.last_direction = 'inbound' then 'pending'");
    expect(sql).toContain("when s.last_message_at >= now() - interval '7 days' then 'open'");
    expect(sql).toContain("else 'closed'");
    expect(sql).toContain("closed_at = case when x.status = 'closed' then x.last_message_at end");
  });

  it('works in keyset batches over the conversations', () => {
    expect(sql).toMatch(/order by c\.id limit 1000/g);
    expect(sql).toContain('c.id > v_after');
  });
});
