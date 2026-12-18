import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { API_SRC, migrationPath } from '@/common/db/repo-paths.test-util';

// Read as text: no database in unit tests; CI's e2e job applies it to a real stack.
const sql = readFileSync(migrationPath('20261219000500_push_unchecked_index.sql'), 'utf8');
const code = sql
  .split('\n')
  .filter((line) => !line.trim().startsWith('--'))
  .join('\n')
  .replace(/\s+/g, ' ')
  .trim();
const repo = readFileSync(join(API_SRC, 'modules/messaging/push/push-receipts.repo.ts'), 'utf8');

const CREATE = [
  'create index if not exists push_notifications_unchecked_idx',
  "on public.push_notifications (sent_at) where ticket_ids <> '{}'::text[];",
].join(' ');
const DROP = 'drop index if exists public.push_notifications_sent_at_idx;';

describe('migration 20261219000500: index only the push rows waiting for a receipt', () => {
  it('keys the sent_at window on the rows unchecked reads: ticket_ids not empty', () => {
    expect(repo).toContain(".gte('sent_at', range.from.toISOString())");
    expect(repo).toContain(".lte('sent_at', range.to.toISOString())");
    expect(repo).toContain(".filter('ticket_ids', 'neq', '{}')");
    expect(code).toContain(CREATE);
  });

  it('drops the full sent_at index only after the partial one is built', () => {
    expect(code).toContain(DROP);
    expect(code.indexOf(CREATE)).toBeLessThan(code.indexOf(DROP));
    expect(code).not.toContain('on public.push_notifications (sent_at);');
    expect([...code.matchAll(/\bdrop\b/gi)]).toHaveLength(1);
  });

  it('runs re-runnably under a short lock timeout, with a manual rollback', () => {
    expect(code.startsWith("set local lock_timeout = '5s';")).toBe(true);
    expect(code).not.toMatch(/create index (?!if not exists)/);
    expect(code).not.toMatch(/\b(alter|insert|update|delete|truncate|concurrently)\b/i);
    expect(sql).toContain('MANUAL ROLLBACK');
    expect(sql).toContain('create index if not exists push_notifications_sent_at_idx');
  });
});
