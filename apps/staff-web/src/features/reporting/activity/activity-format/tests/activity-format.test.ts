import { describe, expect, it } from 'vitest';
import { t, locale } from '@ab/web-kit';
import {
  actionLabel,
  durationText,
  entityLink,
  formatAt,
  resultLabel,
  resultStyle,
  roleLabel,
} from '@/features/reporting/activity/activity-format/activity-format';

/** The cycle the suite reads times in (test-setup saves 24 h). */
const C24 = { cycle: '24', locale } as const;

describe('activity labels', () => {
  it('uses the exact label of a known action', () => {
    expect(actionLabel('expenses.create', 'expenses')).toBe(t.activity.actions.expenses.create);
    expect(actionLabel('authSession.loginFailed', null)).toBe(t.activity.actions.authSession.loginFailed);
  });

  it('falls back to «verb + entity», then to the raw key', () => {
    expect(actionLabel('guardians.update', 'guardians')).toBe(`${t.activity.verbs.update} ${t.activity.entities.guardians}`);
    expect(actionLabel('lessonActions.reopen', 'lessons')).toBe('lessonActions.reopen');
    expect(actionLabel('weird', null)).toBe('weird');
  });

  it('labels roles and results; unknown roles show raw', () => {
    expect(roleLabel('public')).toBe(t.activity.roles.public);
    expect(roleLabel('robot')).toBe('robot');
    expect(resultLabel(201)).toBe(t.activity.ok);
    expect(resultLabel(404)).toBe(t.activity.error.replace('{status}', '404'));
    expect(resultStyle(500).tone).toBe('bad');
    expect(resultStyle(204).tone).toBe('ok');
  });
});

describe('formatAt / entityLink', () => {
  it('shows the time in the academy zone (Riyadh, UTC+3), 24h', () => {
    expect(formatAt('2026-10-05T21:30:00Z', { ...C24, tz: 'Asia/Riyadh' })).toMatch(/00:30/);
  });

  it('reads in the zone it is given, not a stored one', () => {
    expect(formatAt('2026-10-05T21:30:00Z', { ...C24, tz: 'Africa/Cairo' })).toMatch(/00:30/);
    expect(formatAt('2026-10-05T21:30:00Z', { ...C24, tz: 'UTC' })).toMatch(/21:30/);
  });

  it('links students and teachers to their profiles only', () => {
    expect(entityLink('students', 's1')).toEqual({ to: '/admin/students/$studentId', params: { studentId: 's1' } });
    expect(entityLink('teachers', 't1')).toEqual({ to: '/admin/teachers/$teacherId', params: { teacherId: 't1' } });
    expect(entityLink('expenses', 'e1')).toBeNull();
    expect(entityLink('students', null)).toBeNull();
  });
});

describe('durationText (developer data only where it helps: failures, UX-R2-97)', () => {
  it('a failed request shows its duration', () => {
    expect(durationText({ status: 500, duration_ms: 1200 })).toBe(t.activity.ms.replace('{n}', '1200'));
    expect(durationText({ status: 400, duration_ms: 3 })).toBe(t.activity.ms.replace('{n}', '3'));
  });

  it('a successful one shows none', () => {
    expect(durationText({ status: 200, duration_ms: 42 })).toBeNull();
    expect(durationText({ status: 399, duration_ms: 42 })).toBeNull();
  });
});
