import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MIGRATIONS_DIR } from '@/common/db/repo-paths.test-util';

// Migration 20261226000100 (docs/79 §5). No database runs in unit tests: this pins its shape.
const sql = readFileSync(join(MIGRATIONS_DIR, '20261226000100_lesson_call_kinds.sql'), 'utf8');
const code = sql
  .split('\n')
  .filter((l) => !l.trimStart().startsWith('--') && l.trim())
  .join('\n');

describe('migration 20261226000100: the lesson call push kinds', () => {
  it('adds the call and the missed call re-runnably, under a lock timeout, and nothing else', () => {
    expect(code.split('\n')).toEqual([
      "set local lock_timeout = '5s';",
      "alter type public.push_kind add value if not exists 'lesson_call';",
      "alter type public.push_kind add value if not exists 'lesson_call_missed';",
    ]);
  });

  it('says how to roll back', () => {
    expect(sql).toContain('MANUAL ROLLBACK');
  });
});
