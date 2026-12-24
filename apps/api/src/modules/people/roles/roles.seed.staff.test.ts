import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { STAFF_PERMISSION_KEYS } from '@ab/catalog';
import { describe, expect, it } from 'vitest';
import { MIGRATIONS_DIR } from '@/common/db/repo-paths.test-util';

const SQL = readFileSync(join(MIGRATIONS_DIR, '20261231000110_staff_keys.sql'), 'utf8');
const code = SQL.replace(/--.*$/gm, '').replace(/\s+/g, ' ');

describe('migration staff_keys: the staff keys (docs/81-hr.md §4)', () => {
  it('seeds each key of the catalog once, for the admin system role alone', () => {
    const rows = code.matchAll(
      /select r\.id, '([a-z.]+)' from public\.roles r where ([^;]+?) on conflict do nothing;/g,
    );
    expect([...rows].map((m) => [m[1], m[2]])).toEqual(
      STAFF_PERMISSION_KEYS.map((key) => [key, "r.is_system and r.key = 'admin'"]),
    );
    expect(code.match(/insert into/g)).toHaveLength(STAFF_PERMISSION_KEYS.length);
  });

  it('removes nothing, and has a lock timeout and a rollback', () => {
    expect(code).not.toMatch(/\bdelete\b|\bupdate\b/);
    expect(code).toContain("set local lock_timeout = '5s';");
    expect(SQL).toContain('MANUAL ROLLBACK');
  });
});
