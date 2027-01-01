import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MIGRATIONS_DIR } from '@/common/db/repo-paths.test-util';

// The counting itself runs against Postgres in e2e/tests/teaching/classroom-servers.sql.spec.ts.
const sql = readFileSync(join(MIGRATIONS_DIR, '20261229000700_classroom_servers.sql'), 'utf8');
const code = sql.replace(/^\s*--.*$/gm, '');

describe('migration classroom_servers', () => {
  it('seeds the switch and the limit, never over a stored choice', () => {
    expect(code).toContain("('classroom_server', '\"auto\"'::jsonb)");
    expect(code).toContain("('classroom_cloud_hours', '82'::jsonb)");
    expect(code).toContain('on conflict (key) do nothing');
  });

  it('only the API reads the tables and the function', () => {
    expect(code).toContain('alter table public.room_servers enable row level security');
    expect(code).toContain('alter table public.livekit_cloud_sessions enable row level security');
    expect(code).toMatch(
      /revoke all on public\.room_servers, public\.livekit_cloud_sessions from anon, authenticated/,
    );
    expect(code).toMatch(/room_server_state\(text\) from public, anon, authenticated/);
    expect(code).not.toMatch(/create policy/i);
  });

  it('is expand-only: a lock timeout, a manual rollback, nothing dropped', () => {
    expect(code).toContain("set local lock_timeout = '5s'");
    expect(sql).toContain('MANUAL ROLLBACK');
    expect(code).not.toMatch(/\b(drop|truncate|delete from)\b/i);
  });
});
