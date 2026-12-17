import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MIGRATIONS_DIR } from '@/common/db/repo-paths.test-util';

// Migration 20261221000110 (docs/76 §5). No database runs in unit tests: this pins its shape;
// e2e/tests/teaching/attend-keys.sql.spec.ts runs it.
const read = (file: string) => readFileSync(join(MIGRATIONS_DIR, file), 'utf8');
const strip = (sql: string) =>
  sql.split('\n').filter((l) => !l.trimStart().startsWith('--')).join('\n');
const sql = read('20261221000110_lesson_attend_ring.sql');
const code = strip(sql);
const fnOf = (text: string) => {
  const start = text.indexOf('function public.edit_lesson_time');
  return text.slice(start, text.indexOf('end $$;', start));
};

describe('migration 20261221000110: the ring channel and the attendance keys', () => {
  it('adds ring_channel re-runnably, false by default, under a lock timeout', () => {
    expect(code).toContain("set local lock_timeout = '5s';");
    expect(code).toContain('add column if not exists ring_channel boolean not null default false');
    expect(sql).toContain('MANUAL ROLLBACK');
  });

  it('frees the ask and ring keys of the moved lesson only', () => {
    expect(fnOf(code)).toContain("or dedup_key like 'lesson\\_attend\\_%:lesson:' || v_id::text || ':%';");
  });

  it('is the newest edit_lesson_time plus that one line: the teacher clash lock stays', () => {
    const newest = strip(read('20261123000200_teacher_clash_lock.sql'));
    const mine = fnOf(code).replace(
      "\n        or dedup_key like 'lesson\\_attend\\_%:lesson:' || v_id::text || ':%';",
      ';',
    );
    expect(mine).toBe(fnOf(newest));
    expect(mine).toContain('perform public.lock_teachers(');
    expect(mine).toContain('perform public.raise_teacher_clash(');
  });

  it('keeps it service-role only', () => {
    expect(code).toContain('revoke execute on function public.edit_lesson_time(jsonb) from public, anon, authenticated;');
    expect(code).toContain('grant execute on function public.edit_lesson_time(jsonb) to service_role;');
  });
});
