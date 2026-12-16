import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PRICE_TABLE_V1, priceTableSchema } from '@ab/money';
import { describe, expect, it } from 'vitest';
import { MIGRATIONS_DIR } from '@/common/db/repo-paths.test-util';

const raw = readFileSync(join(MIGRATIONS_DIR, '20261217000400_price_lists.sql'), 'utf8');
const sql = raw.replace(/--.*$/gm, '');
const seed = /insert into public\.price_lists \(version, data, note\)\s+values \(1, '([^']+)'::jsonb/;

describe('migration 20261217000400 price_lists', () => {
  it('seeds v1 with exactly PRICE_TABLE_V1 (catalog.ts before versions)', () => {
    const json = seed.exec(sql)?.[1] ?? '';
    const data = priceTableSchema.parse(JSON.parse(json));
    expect(data).toEqual(PRICE_TABLE_V1);
  });

  it('a version is never updated, deleted or truncated', () => {
    expect(sql).toMatch(/before update or delete on public\.price_lists/);
    expect(sql).toMatch(/before truncate on public\.price_lists/);
    expect(sql).toContain("raise exception 'price_list_immutable");
  });

  it('publish takes the next number under a lock, replays a request, enqueues its event', () => {
    expect(sql).toContain("pg_advisory_xact_lock(hashtextextended('ab:price-list-publish', 0))");
    expect(sql).toMatch(/where client_request_id = p_request;\s+if found then\s+return v_row;/);
    expect(sql).toContain('coalesce(max(version), 0) + 1');
    expect(sql).toMatch(/p_based_on is distinct from[\s\S]+raise exception 'price_list_stale'/);
    expect(sql).toMatch(/enqueue_domain_event\('pricing\.price_list_published',/);
    expect(sql).toMatch(/jsonb_build_object\('price_list_id', v_row\.id\)\);/);
  });

  it('only the service role reads or publishes', () => {
    expect(sql).toContain('alter table public.price_lists enable row level security;');
    expect(sql).toContain('revoke all on public.price_lists from anon, authenticated;');
    expect(sql).toMatch(/revoke execute on function public\.publish_price_list[^;]+from public, anon/);
    expect(sql).toMatch(/security definer set search_path = ''/);
  });

  it('pins paid students and records v1 on every existing package', () => {
    expect(sql).toMatch(/p\.kind = 'payment' and p\.amount > 0/);
    expect(sql).toMatch(/update public\.subscriptions s set price_list_id = v1\.id/);
    expect(sql).toContain('create index if not exists students_price_list_idx');
    expect(sql).toContain('create index if not exists subscriptions_price_list_idx');
  });
});
