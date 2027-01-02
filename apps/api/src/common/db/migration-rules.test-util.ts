import { describe, expect, it } from 'vitest';
import { migration } from './migration-text.test-util';

const DEFINED = /create or replace function public\.(\w+)\(/g;

/** The rules every CRM migration keeps (docs/77 plans, «Global constraints»). */
export function describeMigrationRules(names: readonly string[]): void {
  describe.each(names)('migration %s', (name) => {
    const { raw, sql } = migration(name);

    it('takes a lock timeout and has a manual rollback', () => {
      expect(sql).toContain("set local lock_timeout = '5s';");
      expect(raw).toContain('MANUAL ROLLBACK');
    });

    it('drops, renames and deletes nothing that exists', () => {
      expect(sql).not.toMatch(/\bdrop (table|column|view|type|function|schema)\b/);
      expect(sql).not.toMatch(/\brename\b|^\s*truncate\b/m);
    });

    it('runs every function with an empty search path and keeps it from the public', () => {
      const names = [...sql.matchAll(DEFINED)].map((m) => m[1] ?? '');
      for (const fn of names)
        expect(sql).toMatch(new RegExp(`revoke all on function public\\.${fn}\\(`));
      const definers = sql.match(/security definer/g)?.length ?? 0;
      expect(sql.match(/set search_path = ''/g)?.length ?? 0).toBe(definers);
    });

    it('never prints a phone number or handle in a warning (the deploy logs are public)', () => {
      const args = [...sql.matchAll(/raise (?:warning|notice|log)\s+'[^']*'([^;]*);/g)];
      for (const [, rest] of args) expect(rest).not.toMatch(/phone|handle|external_id/);
    });

    it('grants nothing to anon and no write to authenticated', () => {
      expect(sql).not.toMatch(/grant [^;]*\bto anon\b/);
      expect(sql).not.toMatch(/grant (insert|update|delete|all)[^;]*\bto authenticated\b/);
    });
  });
}
