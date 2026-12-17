import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { API_SRC, migrationPath } from '@/common/db/repo-paths.test-util';

// Read as text: no database in unit tests; CI's e2e job applies it to a real stack.
const sql = readFileSync(migrationPath('20261219000200_hot_query_indexes.sql'), 'utf8');
const code = sql
  .split('\n')
  .filter((line) => !line.trim().startsWith('--'))
  .join('\n')
  .replace(/\s+/g, ' ');
const repo = readFileSync(
  join(API_SRC, 'modules/messaging/webhook/external/inbound/inbound-catchup.repo.ts'),
  'utf8',
);

describe('migration 20261219000200: indexes for the hot reads', () => {
  it.each([
    ['line', "query.eq('line', scope.line)"],
    ['number_id', "query.eq('number_id', scope.numberId)"],
  ])('indexes the newest inbound message by %s the way newestInbound reads it', (key, filter) => {
    expect(repo).toContain(".eq('direction', 'inbound')");
    expect(repo).toContain(filter);
    expect(repo).toContain(".order('created_at', { ascending: false })");
    expect(code).toContain(
      `on public.messages (${key}, created_at desc) where direction = 'inbound';`,
    );
  });

  it('indexes the push receipts window on sent_at', () => {
    expect(code).toContain('on public.push_notifications (sent_at);');
  });

  it.each([
    ['leads', 'assigned_to'],
    ['leads', 'converted_guardian_id'],
    ['leads', 'created_by'],
    ['audit_log', 'actor_id'],
    ['import_items', 'first_run_id'],
    ['google_sync_items', 'report_id'],
  ])('indexes the %s.%s foreign key', (table, column) => {
    expect(code).toContain(`on public.${table} (${column}) where ${column} is not null;`);
  });

  it('only adds indexes, re-runnably, under a short lock timeout', () => {
    expect(code).not.toMatch(/\b(drop|alter|insert|update|delete|truncate)\b/i);
    expect([...code.matchAll(/create index if not exists/g)]).toHaveLength(9);
    expect(code).not.toMatch(/create index (?!if not exists)/);
    expect(code).toContain("set local lock_timeout = '5s';");
    expect(sql).toContain('MANUAL ROLLBACK');
  });
});
