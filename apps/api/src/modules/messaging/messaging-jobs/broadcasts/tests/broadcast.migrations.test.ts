import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { REPO_ROOT } from '@/common/db/repo-paths.test-util';

// No database runs in unit tests: these pin the shape of the campaigns migrations. Their
// behaviour is proved by e2e/tests/messaging/crm-broadcast*.sql.spec.ts in CI.
const dir = join(REPO_ROOT, 'packages/db/supabase/migrations');
const files = readdirSync(dir).filter((f) => /^202701020001\d\d_broadcast_/.test(f));
const sql = (name: string): string => readFileSync(join(dir, name), 'utf8');
const code = (text: string): string =>
  text
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('--'))
    .join('\n');

const FUNCTION = /create or replace function (public\.\w+)\(([^)]*)\)/g;
const definers = (text: string): string[] =>
  code(text)
    .split(/(?=create or replace function)/)
    .filter((part) => part.startsWith('create or replace function'))
    .filter((part) => part.slice(0, part.indexOf('$$')).includes('security definer'))
    .map((part) => part.slice(0, part.indexOf('$$')));

describe('the campaigns migrations', () => {
  it('are all here, in their range', () => {
    expect(files.map((f) => f.slice(0, 14))).toEqual(
      ['100', '110', '120', '130', '140', '150', '160'].map((n) => `20270102000${n}`),
    );
  });

  it.each(files)('%s waits at most 5 s for a lock and says how to roll back', (file) => {
    expect(sql(file)).toContain("set local lock_timeout = '5s';");
    expect(sql(file)).toContain('-- MANUAL ROLLBACK');
  });

  it.each(files)('%s: every definer has an empty search path', (file) => {
    for (const head of definers(sql(file))) expect(head).toContain("set search_path = ''");
  });

  it.each(files)('%s: no function is left callable by clients', (file) => {
    const text = code(sql(file));
    for (const [, name] of text.matchAll(FUNCTION)) {
      expect(text).toMatch(
        new RegExp(
          `revoke all on function ${name ?? ''}\\([^)]*\\)\\s+from public, anon, authenticated`,
        ),
      );
    }
  });

  it('the tables keep RLS on with nothing granted to clients', () => {
    const text = sql('20270102000100_broadcast_tables.sql');
    for (const table of ['crm_broadcasts', 'crm_broadcast_people']) {
      expect(text).toContain(`alter table public.${table} enable row level security;`);
      expect(text).toContain(`revoke all on public.${table} from public, anon, authenticated;`);
      expect(text).not.toMatch(
        new RegExp(`grant [a-z, ]+ on public\\.${table} to (anon|authenticated)`),
      );
    }
  });

  it('nobody twice: one row per contact and per address, one running campaign per number', () => {
    const text = sql('20270102000100_broadcast_tables.sql');
    expect(text).toContain('unique (broadcast_id, contact_id)');
    expect(text).toContain('unique (broadcast_id, channel, external_id)');
    expect(text).toMatch(
      /crm_broadcasts_one_running\s+on public\.crm_broadcasts \(sender_key\) where state = 'running'/,
    );
  });

  it('the slice keys every row, takes the campaign lock first and the phone locks in order', () => {
    const text = code(sql('20270102000140_broadcast_slice.sql'));
    expect(text.indexOf('pg_advisory_xact_lock(852, 0)')).toBeGreaterThan(-1);
    expect(text).toContain('on conflict (dedup_key) do nothing');
    expect(text).toContain("'broadcast:' || b.id || ':' || c.contact_id");
    expect(text).toContain('order by hashtext(p.external_id), p.external_id');
    expect(text).toContain("'slow', 'broadcast', b.id, v_key");
    expect(text).toContain("public.crm_marketing_allowed('whatsapp', v_ids)");
  });

  it('a start compares the counts it writes with the counts the person saw', () => {
    const text = code(sql('20270102000130_broadcast_move.sql'));
    expect(text).toContain("raise exception 'estimate_changed' using errcode = 'P0001'");
    expect(text).toContain("raise exception 'empty_audience'");
    expect(text).toContain('b.state <> p_from or b.version <> p_version');
  });

  it('no «everyone»: an unknown audience source is refused', () => {
    const text = code(sql('20270102000120_broadcast_audience.sql'));
    expect(text).toContain("v_kind not in ('filter', 'people', 'group')");
    expect(text).toContain("raise exception 'view_not_usable' using errcode = '22023'");
  });

  it('the stop reasons the slice writes are the words the apps know', () => {
    const text = code(sql('20270102000140_broadcast_slice.sql'));
    for (const reason of ['contact_gone', 'became_family', 'left_audience', 'wrote_after_start'])
      expect(text).toContain(`'${reason}'`);
  });
  it('matches the never-members on every address, the picked one included', () => {
    const audience = code(sql(files.find((f) => f.includes('_audience')) ?? ''));
    const members = audience.slice(
      audience.indexOf('members as ('),
      audience.indexOf('select m.id'),
    );
    for (const table of ['teachers t', 'profiles p', 'job_applicants j', 'wa_numbers w']) {
      expect(members).toContain(table);
    }
    expect(members).not.toMatch(/= any \(x\.phones\)\)\s*\n\s*and p\.role/);
    expect(members.match(/any \(x\.all_ids\)/g)?.length).toBe(5);
  });
  it('picks only people in their day, so those resting never hold the queue', () => {
    const slice = code(sql(files.find((f) => f.includes('_slice')) ?? ''));
    expect(slice).toContain("between time '08:00' and time '22:59:59'");
    expect(slice).toContain("p.state = 'waiting' and p_zones ? p.contact_id::text");
  });
  it.each(files)('%s: every function body balances its parentheses', (file) => {
    const bare = code(sql(file)).replace(/'[^']*'/g, "''");
    for (const body of bare.split('$$').filter((_, n) => n % 2 === 1)) {
      expect(body.split('(').length).toBe(body.split(')').length);
    }
  });
});
