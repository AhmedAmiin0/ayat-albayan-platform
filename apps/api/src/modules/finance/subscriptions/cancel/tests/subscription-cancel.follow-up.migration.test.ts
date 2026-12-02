import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MIGRATIONS_DIR } from '@/common/db/repo-paths.test-util';

// Migration 20261130000100: the pause race, paused rules and a currency change after a payment.

const raw = readFileSync(join(MIGRATIONS_DIR, '20261130000100_package_cancel_follow_up.sql'), 'utf8');
const sql = raw.replace(/--.*$/gm, '');
const fn = sql.slice(sql.indexOf('create or replace function public.cancel_unused_package'));

describe('migration 20261130000100: cancel_unused_package', () => {
  it('takes active and paused rules', () => {
    expect(fn).toMatch(/r\.status in \('active', 'paused'\);/);
  });

  it('repeats the open-pause check right after the rule locks', () => {
    const lock = fn.indexOf('order by r.id for update;');
    const again = fn.indexOf('cp.rule_ids && v_rules');
    expect(lock).toBeGreaterThan(-1);
    expect(again).toBeGreaterThan(lock);
    expect(fn.slice(again)).toMatch(/^[^;]+raise exception 'has_lessons: subscription %', v_sub using errcode = '23514'/);
  });
});

describe('migration 20261130000100: lessons an open pause holds', () => {
  it('are released before the rules end, so a resume cannot reopen them', () => {
    const held = fn.indexOf('delete from public.course_pause_lessons pl');
    expect(held).toBeGreaterThan(fn.indexOf('cp.rule_ids && v_rules'));
    expect(fn.indexOf("set status = 'ended'")).toBeGreaterThan(held);
    expect(fn.slice(held)).toMatch(/^[^;]+cp\.resumed_at is null[^;]+r\.subscription_id = v_sub;/);
  });
});

describe('migration 20261130000100: subscriptions_currency_unpaid', () => {
  it('a currency change raises package_not_unpaid (P0001) when a payment exists', () => {
    expect(sql).toMatch(/before update of currency on public\.subscriptions/);
    expect(sql).toMatch(/old\.currency is distinct from new\.currency\s+and exists \(select 1 from public\.payments p where p\.subscription_id = new\.id\)/);
    expect(sql).toMatch(/raise exception 'package_not_unpaid' using errcode = 'P0001'/);
  });

  it('is locked down and has a manual rollback', () => {
    expect(sql).toMatch(/subscriptions_currency_unpaid\(\)\s+returns trigger\s+language plpgsql set search_path = ''/);
    expect(sql).toMatch(/revoke execute on function public\.subscriptions_currency_unpaid\(\) from public, anon, authenticated;/);
    expect(raw).toMatch(/MANUAL ROLLBACK.+20261129000100.+drop trigger subscriptions_currency_unpaid/s);
  });
});
