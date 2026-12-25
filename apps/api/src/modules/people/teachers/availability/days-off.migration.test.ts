import { describe, expect, it } from 'vitest';
import { staffMigration } from '@/modules/people/staff/tests/staff-migrations.test-util';

// Read as text; e2e/tests/teaching/days-off-access.sql.spec.ts runs it.

describe('days off are read and written through the API (docs/81-hr.md §3)', () => {
  it('is marked, waits at most five seconds and changes only the grants of the clients', () => {
    const { raw, flat } = staffMigration('days_off_through_api');
    expect(raw.startsWith('-- module: hr\n')).toBe(true);
    expect(raw).toContain('MANUAL ROLLBACK');
    expect(flat.trim()).toBe(
      "set local lock_timeout = '5s'; " +
        'revoke all on public.teacher_time_off from anon, authenticated;',
    );
  });
});
