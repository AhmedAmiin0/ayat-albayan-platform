import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { migrationPath } from '@/common/db/repo-paths.test-util';

// Migration 20261129000200 read as text: no database in unit tests (CI's e2e job applies it).
const raw = readFileSync(migrationPath('20261129000200_payment_link_existing_package.sql'), 'utf8');
const sql = raw.replace(/--.*$/gm, '');

describe('migration 20261129000200: a link says whether it owns its package', () => {
  it('every old link owns its package: a not null column defaulting to true, idempotent', () => {
    expect(sql).toMatch(/add column if not exists owns_package boolean not null default true;/);
    expect(sql).not.toMatch(/\bdrop\b/i);
  });

  it('short-locked, with a manual rollback note', () => {
    expect(sql).toContain("set local lock_timeout = '5s';");
    expect(raw).toMatch(/MANUAL ROLLBACK.+drop column owns_package/s);
  });
});
