import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CRM_PERMISSION_KEYS, defaultGrantsOf } from '@ab/catalog';
import { describe, expect, it } from 'vitest';
import { MIGRATIONS_DIR as MIGRATIONS } from '@/common/db/repo-paths.test-util';

const SQL = readFileSync(join(MIGRATIONS, '20261222000140_crm_permissions.sql'), 'utf8');
const code = SQL.replace(/--.*$/gm, '');

const seededFor = (key: string): string[] => {
  const m = new RegExp(
    `select r\\.id, '${key.replace('.', '\\.')}' from public\\.roles r where r\\.is_system ` +
      `and r\\.key in \\(([^)]*)\\)\\s+on conflict do nothing;`,
  ).exec(code);
  return [...(m?.[1] ?? '').matchAll(/'([a-z]+)'/g)].map((x) => x[1] ?? '');
};

const holders = (key: string) =>
  (['admin', 'teacher', 'assistant', 'sales'] as const).filter((r) =>
    (defaultGrantsOf(r) as readonly string[]).includes(key),
  );

describe('migration 20261222000140: the crm keys (docs/77 §5)', () => {
  it.each(CRM_PERMISSION_KEYS)('seeds %s for exactly the system roles of the catalog', (key) => {
    expect(seededFor(key)).toEqual(holders(key));
  });

  it('custom roles gain notes, close and AI suggestions only through inbox.send', () => {
    expect(code).toMatch(/join public\.roles r on r\.id = rp\.role_id and not r\.is_system/);
    expect(code).toContain("(values ('inbox.notes'), ('inbox.close'), ('inbox.ai_suggest'))");
    expect(code).toMatch(/where rp\.permission = 'inbox\.send'\s+on conflict do nothing;/);
    expect(code).not.toMatch(/inbox\.read_all'\)|'inbox\.claim'\)/);
  });

  it('never touches an existing inbox key, never deletes; has a lock timeout and a rollback', () => {
    expect(code).not.toMatch(/'inbox\.(read|send|media|lists)' from/);
    expect(code).not.toMatch(/\bdelete\b|\bupdate\b/);
    expect(code).toContain("set local lock_timeout = '5s';");
    expect(SQL).toContain('MANUAL ROLLBACK');
  });
});
