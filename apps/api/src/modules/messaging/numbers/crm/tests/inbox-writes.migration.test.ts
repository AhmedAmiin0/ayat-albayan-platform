import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { migrationPath } from '@/common/db/repo-paths.test-util';

// Migration 20261227000140 read as text; CI's e2e job applies it to a real stack.
const raw = readFileSync(migrationPath('20261227000140_inbox_writes.sql'), 'utf8');
const sql = raw.replace(/--.*$/gm, '');
const flat = sql.replace(/\s+/g, ' ');

const FUNCTIONS = [
  'crm_inbox_seers(uuid, uuid[], text)',
  'crm_inbox_tell(text, jsonb, uuid)',
  'crm_inbox_take(uuid, uuid)',
  'crm_inbox_assign(uuid, uuid, uuid)',
  'crm_inbox_set_status(uuid, public.conversation_status, public.conversation_status, timestamptz)',
  'crm_inbox_add_note(uuid, uuid, text, uuid[])',
  'crm_inbox_wake_tell(timestamptz)',
  'crm_inbox_turns()',
  'crm_inbox_assign_queue(integer)',
  'crm_inbox_claim_many(jsonb)',
];

describe('migration 20261227000140: the inbox writes and their events', () => {
  it('has a lock timeout and a manual rollback', () => {
    expect(sql).toContain("set local lock_timeout = '5s';");
    expect(raw).toContain('MANUAL ROLLBACK');
  });

  it('every write enqueues its event in the same transaction', () => {
    expect(sql).toContain('perform public.enqueue_domain_event(p_kind, p_payload');
    for (const kind of ['assigned', 'status_changed', 'note_added'])
      expect(sql).toContain(`'conversation.${kind}'`);
  });

  it('a status change is a compare-and-set on the old status', () => {
    expect(flat).toContain('where c.id = p_conversation and c.status = p_from;');
  });

  it('the wake and the auto-assign events carry their dedup keys', () => {
    expect(sql).toContain("md5('inbox-wake:' || r.id || ':' || extract(epoch from r.was))::uuid");
    expect(sql).toContain("md5('inbox-auto-assign:' || r.conv)::uuid");
  });

  it('never writes the lead owner', () => {
    expect(sql).not.toMatch(/(update|insert into|delete from)\s+public\.leads/);
  });

  it('auto-assign takes only pending, unassigned WhatsApp chats of leads, newest first', () => {
    expect(flat).toContain(
      "where c.status = 'pending' and c.assignee_id is null and c.channel = 'whatsapp'",
    );
    expect(flat).toContain('and k.guardian_id is null and k.teacher_id is null');
    expect(flat).toContain('join public.leads l on l.id = k.lead_id');
    expect(flat).toContain('on p.id = l.assigned_to and p.disabled_at is null');
    expect(flat).toContain('order by s.last_inbound_at desc nulls last, c.id desc');
  });

  it('seers apply the page rules: keys from the role, teacher phones, assignee and claim', () => {
    expect(sql).toContain("public.crm_inbox_holds(v_role, 'inbox.read')");
    expect(sql).toContain('public.teacher_thread_phones(v_teacher)');
    expect(sql).toContain("public.crm_inbox_holds(v_role, 'inbox.claim')");
  });

  it('every function is security definer, search_path empty and service role only', () => {
    expect(sql.match(/security definer set search_path = ''/g)).toHaveLength(FUNCTIONS.length);
    for (const f of FUNCTIONS) {
      expect(flat).toContain(
        `revoke all on function public.${f} from public, anon, authenticated;`,
      );
      expect(flat).toContain(`grant execute on function public.${f} to service_role;`);
    }
  });
});
