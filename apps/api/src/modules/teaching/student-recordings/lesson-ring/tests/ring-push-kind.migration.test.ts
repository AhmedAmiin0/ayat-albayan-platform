import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MIGRATIONS_DIR } from '@/common/db/repo-paths.test-util';

// Migration 20261224000200 (docs/76 §9.4). No database runs in unit tests: this pins its shape.
const sql = readFileSync(join(MIGRATIONS_DIR, '20261224000200_lesson_ring_call_push_kind.sql'), 'utf8');
const code = sql.split('\n').filter((l) => !l.trimStart().startsWith('--') && l.trim()).join('\n');

describe('migration 20261224000200: the ring push kind', () => {
  it('adds lesson_ring_call re-runnably, under a lock timeout, and nothing else', () => {
    expect(code.split('\n')).toEqual([
      "set local lock_timeout = '5s';",
      "alter type public.push_kind add value if not exists 'lesson_ring_call';",
    ]);
  });

  it('says how to roll back', () => {
    expect(sql).toContain('MANUAL ROLLBACK');
  });
});
