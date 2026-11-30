import { describe, expect, it } from 'vitest';
import { dayRowClass } from '@/features/people/teachers/availability/AvailabilityDay/week-classes';

describe('dayRowClass', () => {
  it('a plain day has no tint', () => {
    const c = dayRowClass(null, false);
    expect(c).toContain('border-t');
    expect(c).not.toContain('bg-');
  });

  it('today is gold', () => {
    expect(dayRowClass(null, true)).toContain('bg-gold-wash/40');
  });

  it('a problem is red, even today', () => {
    const c = dayRowClass('overlap', true);
    expect(c).toContain('bg-danger-soft/55');
    expect(c).not.toContain('bg-gold-wash');
  });
});
