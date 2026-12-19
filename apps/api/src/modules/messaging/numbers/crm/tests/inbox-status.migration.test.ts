import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { migrationPath } from '@/common/db/repo-paths.test-util';

// Migration 20261227000110 read as text; the trigger, the claim race and the wake run on a real
// database in e2e/tests/messaging/crm-inbox-status.sql.spec.ts.
const raw = readFileSync(migrationPath('20261227000110_inbox_status.sql'), 'utf8');
const sql = raw.replace(/--.*$/gm, '');

const FUNCTIONS = [
  'crm_inbox_status_follow()',
  'crm_inbox_claim(uuid, uuid)',
  'crm_inbox_wake(timestamptz)',
];

describe('migration 20261227000110: the status trigger, claim and wake', () => {
  it('has a lock timeout and a manual rollback', () => {
    expect(sql).toContain("set local lock_timeout = '5s';");
    expect(raw).toContain('MANUAL ROLLBACK');
  });

  it('follows each new message after insert, once conversation_id is set', () => {
    expect(sql).toContain('drop trigger if exists messages_inbox_status on public.messages;');
    expect(sql).toMatch(
      /create trigger messages_inbox_status after insert on public\.messages\s+for each row/,
    );
    expect(sql).toContain('new.conversation_id');
  });

  it('inbound → pending from any status, clearing the snooze and the close', () => {
    expect(sql).toMatch(
      /set status = 'pending', snoozed_until = null, closed_at = null\s+where c\.id = new\.conversation_id/,
    );
  });

  it("a person's reply → open only from pending; an automated send moves nothing", () => {
    expect(sql).toMatch(
      /set status = 'open'\s+where c\.id = new\.conversation_id and c\.status = 'pending' and new\.created_by is not null;/,
    );
  });

  it('a message created more than a day ago moves nothing', () => {
    expect(sql).toContain("new.created_at < now() - interval '1 day'");
  });

  it('a failure never aborts the message insert: it warns and returns', () => {
    expect(sql).toMatch(/exception when others then\s+raise warning 'crm_inbox_status_follow/);
  });

  it('a claim wins only while nobody holds the chat', () => {
    expect(sql).toMatch(/set assignee_id = p_profile, assigned_at = now\(\)/);
    expect(sql).toContain('where c.id = p_conversation and c.assignee_id is null');
  });

  it('wakes only due snoozes', () => {
    expect(sql).toContain("where c.status = 'snoozed' and c.snoozed_until <= p_now");
  });

  it('every function is security definer, search_path empty and service role only', () => {
    expect(sql.match(/security definer set search_path = ''/g)).toHaveLength(FUNCTIONS.length);
    for (const f of FUNCTIONS)
      expect(sql).toContain(`revoke all on function public.${f} from public, anon, authenticated;`);
    for (const f of FUNCTIONS.slice(1))
      expect(sql).toContain(`grant execute on function public.${f} to service_role;`);
  });
});
