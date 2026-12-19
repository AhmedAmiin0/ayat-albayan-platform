import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MIGRATIONS_DIR } from '@/common/db/repo-paths.test-util';

// Migration 20261228000700 (R-MOB-01). No database runs in unit tests: this pins its shape.
const sql = readFileSync(join(MIGRATIONS_DIR, '20261228000700_app_update_push_kinds.sql'), 'utf8');
const code = sql
  .split('\n')
  .filter((l) => !l.trimStart().startsWith('--') && l.trim())
  .join('\n');

describe('migration 20261228000700: the app update push kinds', () => {
  it('adds both kinds re-runnably, under a lock timeout, and nothing else', () => {
    expect(code.split('\n')).toEqual([
      "set local lock_timeout = '5s';",
      "alter type public.push_kind add value if not exists 'app_update_required';",
      "alter type public.push_kind add value if not exists 'family_app_update';",
    ]);
  });

  it('says how to roll back', () => {
    expect(sql).toContain('MANUAL ROLLBACK');
  });
});
