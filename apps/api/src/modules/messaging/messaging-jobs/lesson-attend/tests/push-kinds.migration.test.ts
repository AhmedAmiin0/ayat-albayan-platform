import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MIGRATIONS_DIR } from '@/common/db/repo-paths.test-util';

// Migration 20261221000100 (docs/76 §5). No database runs in unit tests: this pins its shape.
const sql = readFileSync(join(MIGRATIONS_DIR, '20261221000100_lesson_attend_push_kinds.sql'), 'utf8');
const code = sql.split('\n').filter((l) => !l.trimStart().startsWith('--') && l.trim()).join('\n');

describe('migration 20261221000100: the attendance push kinds', () => {
  it('adds the ask and the ring re-runnably, under a lock timeout, and nothing else', () => {
    expect(code.split('\n')).toEqual([
      "set local lock_timeout = '5s';",
      "alter type public.push_kind add value if not exists 'lesson_attend_ask';",
      "alter type public.push_kind add value if not exists 'lesson_attend_ring';",
    ]);
  });

  it('says how to roll back', () => {
    expect(sql).toContain('MANUAL ROLLBACK');
  });
});
