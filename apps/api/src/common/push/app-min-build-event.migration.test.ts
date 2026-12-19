import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MIGRATIONS_DIR } from '@/common/db/repo-paths.test-util';

// Migration 20261228000710 (R-MOB-01, R-NOT-01). No database in unit tests: this pins its shape.
const raw = readFileSync(join(MIGRATIONS_DIR, '20261228000710_app_min_build_event.sql'), 'utf8');
const sql = raw.split('\n').filter((l) => !l.trimStart().startsWith('--')).join('\n');

describe('migration 20261228000710: app.min_build_raised from the settings store', () => {
  it('fires on a value write of the two min build keys only', () => {
    expect(sql).toContain('after insert or update of value on public.settings');
    expect(sql).toContain("when (new.key in ('app_min_build_staff', 'app_min_build_family'))");
    expect(sql).not.toMatch(/when \([^)]*old\./);
  });

  it('casts only after the type check, so a bad stored value never fails the save', () => {
    const guard = sql.indexOf("if jsonb_typeof(new.value) is distinct from 'number' then");
    expect(guard).toBeGreaterThan(-1);
    expect(sql.indexOf('(new.value)::numeric')).toBeGreaterThan(guard);
    expect(sql).toContain("if tg_op = 'UPDATE' and jsonb_typeof(old.value) = 'number' then");
    expect(sql).not.toMatch(/raise /);
  });

  it('enqueues only a whole raise above the stored value, inside int range', () => {
    expect(sql).toContain('v_old := greatest((old.value)::numeric, 0);');
    expect(sql).toContain('if v_new > v_old and v_new = trunc(v_new) and v_new <= 2147483647 then');
  });

  it('carries exactly side and min_build under the catalogue kind', () => {
    expect(sql).toContain("perform public.enqueue_domain_event('app.min_build_raised'");
    const payload = /jsonb_build_object\(([\s\S]*?)\)\);/.exec(sql)?.[1] ?? '';
    expect([...payload.matchAll(/^\s*'(\w+)',/gm)].map((m) => m[1])).toEqual(['side', 'min_build']);
    expect(payload).toContain("when 'app_min_build_staff' then 'staff'");
    expect(payload).toContain("when 'app_min_build_family' then 'family'");
    expect(payload).toContain("'min_build', v_new::int");
  });

  it('is closed to clients, re-runnable and says how to roll back', () => {
    expect(sql).toContain("security definer set search_path = ''");
    expect(sql).toContain(
      'revoke execute on function public.enqueue_app_min_build_raised() from public, anon, authenticated;',
    );
    expect(sql).toContain(
      'drop trigger if exists settings_app_min_build_raised on public.settings;',
    );
    expect(sql).toContain("set local lock_timeout = '5s';");
    expect(raw).toContain('MANUAL ROLLBACK');
  });
});
