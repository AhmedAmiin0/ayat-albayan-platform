import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { REPO_ROOT } from '@/common/db/repo-paths.test-util';

// docs/71 Part 2: a teacher reads chats only through the API, which masks phones. No database runs
// in unit tests, so this pins the migration's shape.
const dir = join(REPO_ROOT, 'packages/db/supabase/migrations');
const sql = readFileSync(join(dir, '20261217000200_teacher_chat_ref.sql'), 'utf8');
const realtime = readFileSync(join(dir, '20261028000860_inbox_realtime.sql'), 'utf8');

describe('migration 20261217000200: teachers stop reading phones from the database', () => {
  it('drops the teacher select policy on messages', () => {
    expect(sql).toContain('drop policy if exists messages_teacher_read on public.messages;');
    expect(sql).not.toMatch(/create policy messages_teacher_read/);
  });

  it('drops the teacher self-read of teacher_thread_reads (it carries phones); the admin read stays', () => {
    expect(sql).toContain(
      'drop policy if exists teacher_thread_reads_self on public.teacher_thread_reads;',
    );
    expect(sql).not.toContain('teacher_thread_reads_admin');
  });

  it('my_thread_phones() is no longer callable by clients', () => {
    expect(sql).toContain(
      'revoke execute on function public.my_thread_phones() from public, anon, authenticated;',
    );
  });

  it('teachers stop reading wa_calls rows (phones), so its Realtime carries nothing to them', () => {
    expect(sql).toContain('drop policy if exists wa_calls_teacher_read on public.wa_calls;');
    expect(sql).not.toMatch(/create policy wa_calls_teacher_read/);
    expect(sql).not.toContain('in_my_threads');
  });

  it('the staff inbox Realtime stays admin and sales only (migration 20261028000860)', () => {
    expect(realtime).toContain("p.role in ('admin', 'sales')");
    expect(sql).not.toContain('inbox_live_reader');
  });
});
