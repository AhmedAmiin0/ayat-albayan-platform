import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MIGRATIONS_DIR } from '@/common/db/repo-paths.test-util';

// Migration 20261224000210 (docs/76 §9.3, §9.8). No database runs in unit tests: this pins its
// shape; e2e/tests/teaching/lesson-ring.sql.spec.ts runs it.
const sql = readFileSync(join(MIGRATIONS_DIR, '20261224000210_lesson_rings.sql'), 'utf8');
const code = sql
  .split('\n')
  .filter((l) => !l.trimStart().startsWith('--'))
  .join('\n');
const fnOf = (text: string) => {
  const start = text.indexOf('function public.lesson_ring_answered()');
  return text.slice(start, text.indexOf('$$;', start));
};

describe('migration 20261224000210: lesson_rings', () => {
  it('runs under a lock timeout, re-runnably, and says how to roll back', () => {
    expect(code).toContain("set local lock_timeout = '5s';");
    expect(code).toContain('create table if not exists public.lesson_rings (');
    expect(sql).toContain('MANUAL ROLLBACK');
    expect(sql).toContain('drop table if exists public.lesson_rings;');
  });

  it('holds the limit of two per pair in the database', () => {
    expect(code).toContain('seq smallint not null check (seq between 1 and 2)');
    expect(code).toContain('unique (lesson_id, student_id, direction, seq)');
    expect(code).toContain("default now() + interval '30 seconds'");
    expect(code).toContain('check ((answer is null) = (answered_at is null))');
  });

  it('indexes the caller, the student and the answerer', () => {
    expect(code).toContain('on public.lesson_rings (caller_profile_id);');
    expect(code).toContain('on public.lesson_rings (student_id);');
    expect(code).toMatch(/on public\.lesson_rings \(answered_by\)\s+where answered_by is not null;/);
  });

  it('lets a login read only its own rings and write none', () => {
    expect(code).toContain('alter table public.lesson_rings enable row level security;');
    expect(code).toContain('revoke all on public.lesson_rings from anon, authenticated;');
    expect(code).toContain('grant select on public.lesson_rings to authenticated;');
    expect(code).toContain('grant all on public.lesson_rings to service_role;');
    expect(code).toMatch(
      /create policy lesson_rings_select_own on public\.lesson_rings for select to authenticated\s+using \(caller_profile_id = \(select auth\.uid\(\)\)\);/,
    );
  });

  it('enqueues one lesson_ring.answered per first answer, with a fixed search path', () => {
    const fn = fnOf(code);
    expect(fn).toContain("security definer set search_path = ''");
    expect(fn).toContain("md5('lesson_ring.answered:' || new.id::text)");
    expect(fn).toContain("public.enqueue_domain_event('lesson_ring.answered',");
    expect(code).toContain(
      'revoke execute on function public.lesson_ring_answered() from public, anon, authenticated;',
    );
    expect(code).toContain('for each row when (old.answer is null and new.answer is not null)');
  });

  it('joins the realtime publication only when it exists and lacks the table', () => {
    expect(code).toContain("select 1 from pg_publication where pubname = 'supabase_realtime'");
    expect(code).toContain("tablename = 'lesson_rings'");
    expect(code).toContain('alter publication supabase_realtime add table public.lesson_rings;');
  });
});
