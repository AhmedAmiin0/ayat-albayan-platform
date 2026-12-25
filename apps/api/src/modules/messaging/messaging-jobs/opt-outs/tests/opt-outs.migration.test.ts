import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { REPO_ROOT } from '@/common/db/repo-paths.test-util';

// No database runs in unit tests: these pin the shape of the stop list's migrations. Their
// behaviour is proved by e2e/tests/messaging/message-opt-outs.sql.spec.ts in CI.
const dir = join(REPO_ROOT, 'packages/db/supabase/migrations');
const read = (name: string): string => readFileSync(join(dir, name), 'utf8');
const list = read('20261231000100_message_opt_outs.sql');
const twin = read('20261231000600_crm_marketing_allowed.sql');
const domain = read('20261001000001_enums.sql');

const code = (sql: string): string =>
  sql
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('--'))
    .join('\n');

describe('migration 20261231000100: one stop list per address', () => {
  it("checks a whatsapp address with the e164 domain's own pattern, everywhere", () => {
    const pattern = /\^\\\+\[1-9\]\[0-9\]\{(\d+),(\d+)\}\$/g;
    const domainPattern = [...domain.matchAll(pattern)].map((m) => m[0]);
    expect(domainPattern).toEqual(['^\\+[1-9][0-9]{7,14}$']);
    const used = [...list.matchAll(pattern)].map((m) => m[0]);
    expect(used).toHaveLength(4);
    expect(new Set(used)).toEqual(new Set(domainPattern));
  });

  it('never lifts a stop when a lead is deleted: the stop belongs to the address', () => {
    expect(code(list)).not.toMatch(/after delete on public\.leads/);
    expect(list).not.toContain('leads_opt_out_end_on_delete');
    expect(list).not.toContain('message_opt_outs_end_lead');
  });
});

describe('migration 20261231000600: the stop list asked inside a transaction', () => {
  const head = 'public.crm_marketing_allowed(p_channel text, p_external_ids text[])';

  it('answers a boolean as a definer with an empty search path, for the service role only', () => {
    expect(twin).toContain(`create or replace function ${head}`);
    expect(twin).toMatch(
      /returns boolean\s+language sql stable security definer set search_path = ''/,
    );
    expect(twin).toContain(`revoke all on function ${head.replace(/p_\w+ /g, '')}`);
    expect(twin).toMatch(/from public, anon, authenticated;/);
    expect(twin).toContain(`grant execute on function ${head.replace(/p_\w+ /g, '')}`);
    expect(twin).toMatch(/to service_role;/);
  });

  it('is false for an empty or null list and for any address with an open marketing stop', () => {
    expect(twin).toContain('coalesce(cardinality(p_external_ids), 0) > 0');
    expect(twin).toContain('not exists');
    expect(twin).toContain("o.topic = 'marketing'");
    expect(twin).toContain('o.ended_at is null');
    expect(twin).toContain('o.external_id = any (p_external_ids)');
  });

  it('is safe to run twice, with a lock timeout and a manual rollback', () => {
    expect(twin).toContain("set local lock_timeout = '5s';");
    expect(twin).toContain('-- MANUAL ROLLBACK');
  });
});
