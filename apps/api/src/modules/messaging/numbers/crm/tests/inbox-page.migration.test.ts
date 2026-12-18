import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { migrationPath } from '@/common/db/repo-paths.test-util';

// Migration 20261223000130 read as text; the page per role × key runs on a real database in
// e2e/tests/messaging/crm-inbox-page.sql.spec.ts.
const raw = readFileSync(migrationPath('20261223000130_inbox_page.sql'), 'utf8');
const sql = raw.replace(/--.*$/gm, '');

const FUNCTIONS = [
  'crm_inbox_holds(uuid, text)',
  'crm_inbox_role(uuid, text)',
  'crm_inbox_page(uuid, text, public.conversation_status, uuid, public.conversation_channel, ' +
    'text, text[], timestamptz, text, int)',
  'crm_inbox_team()',
  'crm_inbox_queue()',
];

describe('migration 20261223000130: the inbox page, team and queue', () => {
  it('has a lock timeout and a manual rollback', () => {
    expect(sql).toContain("set local lock_timeout = '5s';");
    expect(raw).toContain('MANUAL ROLLBACK');
  });

  it('derives the keys from role_permissions, the system admin holding every one', () => {
    expect(sql).toContain('from public.role_permissions rp');
    expect(sql).toContain("(r.is_system and r.key = 'admin')");
    expect(sql).toContain("public.crm_inbox_holds(v_role, 'inbox.claim')");
    expect(sql).toContain("public.crm_inbox_holds(v_role, 'inbox.read_all')");
    expect(sql).toContain("'inbox.preview_as'");
  });

  it("a teacher's own set comes from teacher_thread_phones, as TeacherThreadsRepo.phones", () => {
    expect(sql).toContain('public.teacher_thread_phones(v_teacher)');
  });

  it('joins the summary to its whatsapp conversation and the viewer reads', () => {
    expect(sql).toContain("c.channel = 'whatsapp' and c.external_id = s.phone_e164::text");
    expect(sql).toContain('rd.profile_id = p_viewer and rd.conversation_id = c.id');
  });

  it('pages by keyset, newest first, at most 100 rows', () => {
    expect(sql).toContain('(s.last_message_at, s.phone_e164::text) < (p_after_at, p_after_phone)');
    expect(sql).toContain('order by s.last_message_at desc, s.phone_e164 desc');
    expect(sql).toContain('least(greatest(coalesce(p_limit, 50), 1), 100)');
  });

  it('every function is security definer, search_path empty and service role only', () => {
    expect(sql.match(/security definer set search_path = ''/g)).toHaveLength(FUNCTIONS.length);
    const flat = sql.replace(/\s+/g, ' ');
    for (const f of FUNCTIONS) {
      expect(flat).toContain(
        `revoke all on function public.${f} from public, anon, authenticated;`,
      );
      expect(flat).toContain(`grant execute on function public.${f} to service_role;`);
    }
  });
});
