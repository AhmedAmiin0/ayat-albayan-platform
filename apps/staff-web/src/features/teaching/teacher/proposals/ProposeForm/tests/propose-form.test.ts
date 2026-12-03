import { describe, expect, it } from 'vitest';
import {
  formClass,
  proposeBody,
} from '@/features/teaching/teacher/proposals/ProposeForm/propose-form';

const CAIRO = 'Africa/Cairo';

describe('proposeBody', () => {
  it('turns the wall time in the teacher zone into a UTC instant', () => {
    const body = proposeBody({ date: '2026-10-05', time: '18:00', note: '', tz: CAIRO });
    expect(body).toEqual({ startsAt: '2026-10-05T15:00:00.000Z' });
  });

  it('keeps a trimmed note and drops a blank one', () => {
    const input = { date: '2026-10-05', time: '18:00', tz: CAIRO };
    expect(proposeBody({ ...input, note: '  later  ' }).note).toBe('later');
    expect(proposeBody({ ...input, note: '   ' })).not.toHaveProperty('note');
  });
});

describe('formClass', () => {
  it('draws its own frame only outside a dialog', () => {
    expect(formClass(true)).toBe('grid gap-3');
    expect(formClass(undefined)).toContain('bg-sunk');
  });
});
