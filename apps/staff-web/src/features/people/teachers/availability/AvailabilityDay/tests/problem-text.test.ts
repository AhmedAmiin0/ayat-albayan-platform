import { describe, expect, it } from 'vitest';
import { hhmmText, t, type Clock } from '@ab/web-kit';
import { problemText } from '@/features/people/teachers/availability/AvailabilityDay/problem-text';

const clock: Clock = { cycle: '24', locale: 'ar' };

describe('problemText', () => {
  it('an inverted range gets the end-before-start line', () => {
    expect(problemText('endBeforeStart', [{ start: '10:00', end: '09:00' }], clock)).toBe(
      t.common.endBeforeStart,
    );
  });

  it('an overlap names the span the two ranges share', () => {
    const ranges = [
      { start: '08:00', end: '10:00' },
      { start: '09:00', end: '11:00' },
    ];
    const text = problemText('overlap', ranges, clock);
    expect(text.startsWith(t.availability.overlap)).toBe(true);
    expect(text).toContain(hhmmText('09:00', clock));
    expect(text).toContain(hhmmText('10:00', clock));
  });

  it('an overlap with no shared span found keeps the plain line', () => {
    expect(problemText('overlap', [{ start: '08:00', end: '09:00' }], clock)).toBe(
      t.availability.overlap,
    );
  });
});
