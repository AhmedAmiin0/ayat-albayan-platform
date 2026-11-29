import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MIGRATIONS_DIR } from '@/common/db/repo-paths.test-util';

// Migration 20261129000100: the unused cancel takes the booked schedule with it, in one function.

const raw = readFileSync(join(MIGRATIONS_DIR, '20261129000100_cancel_unused_package.sql'), 'utf8');
const sql = raw.replace(/--.*$/gm, '');

describe('migration 20261129000100: cancel_unused_package', () => {
  it('one function locks the package, ends its rules, cancels its open future lessons, then the package', () => {
    const at = (needle: string) => sql.indexOf(needle);
    expect(at('for update;')).toBeGreaterThan(-1);
    const order = [
      'from public.subscriptions where id = v_sub for update',
      "update public.schedule_rules r\n     set status = 'ended'",
      "'to_status', 'cancelled_by_admin'",
      "set status = 'cancelled', cancel_kind = 'unused'",
    ].map(at);
    expect(order.every((i) => i > -1)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it('only open future lessons of its own rules are cancelled, never chargeable', () => {
    expect(sql).toMatch(
      /r\.subscription_id = v_sub and l\.status in \('scheduled', 'confirmed'\) and l\.starts_at >= v_at/,
    );
    expect(sql).toMatch(/'chargeable', false/);
  });

  it('a rule shared with another student is refused, and the student status is never written', () => {
    expect(sql).toMatch(
      /rs\.student_id <> s\.student_id\) then\s+raise exception 'course_unattributed'/,
    );
    expect(sql).not.toMatch(/update public\.students/);
  });

  it('money, held lessons and commission stay the guard trigger’s job: it fires on the same update', () => {
    expect(raw).toMatch(/subscription_cancel_guard.+re-checks payments/s);
  });

  it('an open pause listing a rule of the package refuses (has_lessons), locked after the package', () => {
    const at = (needle: string) => sql.indexOf(needle);
    expect(at('from public.course_pauses cp where cp.student_id = s.student_id and cp.resumed_at is null for update')).toBeGreaterThan(at('already_cancelled'));
    expect(sql).toMatch(/cp\.rule_ids && \(select[^;]+r\.subscription_id = v_sub\)\)\s+then\s+raise exception 'has_lessons: subscription %', v_sub using errcode = '23514'/);
  });

  it('the re-created guard checks active and paused rules and ignores the rescheduled tombstone', () => {
    const guard = sql.slice(sql.indexOf('create or replace function public.subscription_cancel_guard'));
    expect(guard).toMatch(/r\.status in \('active', 'paused'\)/);
    expect(guard).toMatch(/not in \('cancelled_by_teacher', 'cancelled_by_admin', 'rescheduled'\)/);
    expect(guard).toContain("new.cancel_kind = 'stopped'");
    expect(guard).toContain("o.status <> 'cancelled' or o.cancel_kind = 'stopped'");
    expect(guard).toMatch(/revoke all on function public\.subscription_cancel_guard\(\) from public, anon, authenticated;/);
  });

  it('service role only, with a manual rollback note', () => {
    expect(sql).toMatch(
      /revoke execute on function public\.cancel_unused_package\(jsonb\) from public, anon, authenticated;/,
    );
    expect(sql).toMatch(
      /grant execute on function public\.cancel_unused_package\(jsonb\) to service_role;/,
    );
    expect(raw).toMatch(/MANUAL ROLLBACK.+20261030000991.+drop function public\.cancel_unused_package\(jsonb\)/s);
  });
});
