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
    expect(sql).not.toMatch(/subscription_cancel_guard/);
    expect(raw).toMatch(/subscription_cancel_guard.+re-checks payments/s);
  });

  it('service role only, with a manual rollback note', () => {
    expect(sql).toMatch(
      /revoke execute on function public\.cancel_unused_package\(jsonb\) from public, anon, authenticated;/,
    );
    expect(sql).toMatch(
      /grant execute on function public\.cancel_unused_package\(jsonb\) to service_role;/,
    );
    expect(raw).toMatch(/MANUAL ROLLBACK.+drop function public\.cancel_unused_package\(jsonb\)/);
  });
});
