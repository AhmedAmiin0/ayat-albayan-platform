import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { MIGRATIONS_DIR } from '@/common/db/repo-paths.test-util';

// Migration 20261229000610: no database runs in unit tests, this pins the index the sweep's
// filter proves (the explain SQL spec runs it).
const sql = readFileSync(
  join(MIGRATIONS_DIR, '20261229000610_messages_app_send_open_idx.sql'),
  'utf8',
);

it('a partial index on app_send_until with exactly the sweep filter, re-runnable', () => {
  expect(sql).toContain(
    'create index if not exists messages_app_send_open_idx on public.messages (app_send_until)',
  );
  expect(sql).toContain("where app_send_until is not null and wa_message_id is null and direction = 'outbound'");
  expect(sql).toContain("and status in ('queued', 'failed');");
  expect(sql).toContain("set local lock_timeout = '5s';");
  expect(sql).not.toMatch(/drop index (?!if exists public\.messages_app_send_open_idx)/);
});
