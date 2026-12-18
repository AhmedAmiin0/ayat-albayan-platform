import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MIGRATIONS_DIR } from '@/common/db/repo-paths.test-util';

// Migration 730 (review of #177): the takeover check in one locked statement. No database runs in
// unit tests: this pins its shape; e2e/tests/push-device-claim.sql.spec.ts runs it.
const dir = MIGRATIONS_DIR;
const sql = readFileSync(join(dir, '20261025000730_claim_push_device.sql'), 'utf8');
const code = sql
  .split('\n')
  .filter((l) => !l.trimStart().startsWith('--'))
  .join('\n');

describe('migration 730: claim_push_device', () => {
  it('one lock per token, the row locked, a missing key never counts as proof', () => {
    expect(code).toContain("pg_advisory_xact_lock(hashtextextended('push_device:' || p_token, 0))");
    expect(code).toContain('for update;');
    expect(code).toContain('proven := coalesce(b.device_key_hash = p_presented, false);');
  });

  it('another profile’s live binding without proof: contested, never moved', () => {
    expect(code).toMatch(/b\.profile_id <> p_profile and not proven\s+and exists \(select 1 from public\.push_live_sessions/);
    expect(code).toContain("set contested_at = coalesce(contested_at, now())");
    expect(code).toContain("return 'in_use';");
  });

  it('definer with an empty search_path, service role only, re-runnable', () => {
    expect(code).toContain("security definer set search_path = ''");
    expect(code).toContain('create or replace function public.claim_push_device(');
    expect(code).toContain('revoke all on function public.claim_push_device(text, uuid, uuid, text, text) from public, anon, authenticated;');
    expect(code).toContain('grant execute on function public.claim_push_device(text, uuid, uuid, text, text) to service_role;');
    expect(code).not.toMatch(/\bdrop (table|column|function)\b/i);
  });
});

// The receipts job drops a binding made before the push its DeviceNotRegistered receipt is about:
// a device that registers the same token again must count as new from then on.
const reclaim = readFileSync(join(dir, '20261122000200_claim_push_device_created_at.sql'), 'utf8')
  .split('\n')
  .filter((l) => !l.trimStart().startsWith('--'))
  .join('\n');
const body730 = code.slice(code.indexOf('create or replace'), code.indexOf('end $$;'));

describe('migration 20261122000200: a re-claim renews created_at', () => {
  it('the on conflict update sets created_at = now(), the rest of 730 unchanged', () => {
    expect(reclaim).toMatch(
      /on conflict \(token\) do update set [^;]*contested_at = null, created_at = now\(\);/,
    );
    expect(reclaim.replace(', created_at = now()', '')).toContain(body730);
  });

  it('a refused claim returns before the upsert; definer, grants and revokes as in 730', () => {
    expect(reclaim.indexOf("return 'in_use';")).toBeLessThan(reclaim.indexOf('on conflict'));
    expect(reclaim).toContain("security definer set search_path = ''");
    expect(reclaim).toContain('revoke all on function public.claim_push_device(text, uuid, uuid, text, text) from public, anon, authenticated;');
    expect(reclaim).toContain('grant execute on function public.claim_push_device(text, uuid, uuid, text, text) to service_role;');
    expect(reclaim).not.toMatch(/\bdrop\b/i);
  });
});

// A DeviceNotRegistered binding stays muted until a claim shows a new device: the fingerprint of
// the FCM / APNs token behind the Expo token, a new session, or no proof of the device.
const muted = readFileSync(join(dir, '20261221000200_push_device_unregistered.sql'), 'utf8');
const mutedCode = muted
  .split('\n')
  .filter((l) => !l.trimStart().startsWith('--'))
  .join('\n');
const flat = mutedCode.replace(/\s+/g, ' ');
const SIX = 'public.claim_push_device(text, uuid, uuid, text, text, text)';

describe('migration 20261221000200: mute unregistered tokens until a new device token', () => {
  it('adds the mark and the fingerprint, re-runnable', () => {
    expect(mutedCode).toContain("set local lock_timeout = '5s';");
    expect(mutedCode).toContain('add column if not exists unregistered_at timestamptz');
    expect(mutedCode).toMatch(
      /add column if not exists device_fp text check \(device_fp ~ '\^\[0-9a-f\]\{64\}\$'\)/,
    );
  });

  it('replaces the 5-argument function with a 6-argument one, p_fp defaulting to null', () => {
    const drop = 'drop function if exists public.claim_push_device(text, uuid, uuid, text, text);';
    expect(mutedCode).toContain(drop);
    expect(mutedCode.indexOf(drop)).toBeLessThan(mutedCode.indexOf('create or replace function'));
    expect(mutedCode).toContain('p_fp text default null');
    expect(mutedCode).toContain("security definer set search_path = ''");
  });

  it('keeps 200’s lock, its refusal before the upsert and its foreign-key answer', () => {
    expect(flat).toContain("pg_advisory_xact_lock(hashtextextended('push_device:' || p_token, 0))");
    expect(flat.indexOf("return 'in_use';")).toBeLessThan(flat.indexOf('on conflict'));
    expect(flat).toContain("exception when foreign_key_violation then return 'no_session';");
  });

  it('a fresh claim clears the mark and renews created_at; any other keeps both', () => {
    expect(flat).toContain('fresh := not proven or b.session_id is distinct from p_session');
    expect(flat).toContain('or (p_fp is not null and p_fp is distinct from b.device_fp)');
    expect(flat).toContain(
      "or (p_fp is null and coalesce(b.unregistered_at < now() - interval '1 day', false));",
    );
    expect(flat).toContain('device_fp = coalesce(p_fp, b.device_fp)');
    expect(flat).toContain('unregistered_at = case when fresh then null else b.unregistered_at end');
    expect(flat).toContain('created_at = case when fresh then now() else b.created_at end');
  });

  it('service role only on the 6-argument signature, then PostgREST reloads', () => {
    expect(flat).toContain(`revoke all on function ${SIX} from public, anon, authenticated;`);
    expect(flat).toContain(`grant execute on function ${SIX} to service_role;`);
    const reload = flat.indexOf("notify pgrst, 'reload schema';");
    expect(reload).toBeGreaterThan(flat.indexOf('grant execute'));
  });

  it('says how to roll it back by hand', () => {
    expect(muted).toContain('MANUAL ROLLBACK');
    expect(muted).toContain(`--   drop function ${SIX};`);
    expect(muted).toContain('drop column unregistered_at');
    expect(muted).toContain('drop column device_fp');
  });
});
