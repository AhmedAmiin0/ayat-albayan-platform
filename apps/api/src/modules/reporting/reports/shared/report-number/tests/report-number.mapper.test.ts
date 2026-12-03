import { describe, expect, it } from 'vitest';
import { lessonNumbersOf } from '@/modules/reporting/reports/shared/report-number/report-number.mapper';

const pkg = (id: string, startsOn: string, over: { lessonsUsedBefore?: number } = {}) => ({
  id,
  lessonsTotal: 8,
  startsOn,
  createdAt: `${startsOn}T00:00:00Z`,
  ...over,
});

describe('lessonNumbersOf numbers a lesson inside its package, as the PDF does', () => {
  it('gives the place in the package, not the all-time completed sequence', () => {
    const out = lessonNumbersOf({
      sequence: new Map([['s1', 3]]),
      inPackage: new Map([['s1', 4]]),
      packages: new Map([['s1', [pkg('p1', '2026-11-01')]]]),
    });
    expect(out.get('s1')).toBe(4);
  });

  it('restarts at one in the next package', () => {
    const packages = new Map([['s1', [pkg('p2', '2026-12-01'), pkg('p1', '2026-11-01')]]]);
    const out = lessonNumbersOf({ sequence: new Map(), inPackage: new Map([['s1', 9]]), packages });
    expect(out.get('s1')).toBe(1);
  });

  it('counts the lessons a package used before the platform', () => {
    const packages = new Map([['s1', [pkg('p1', '2026-11-01', { lessonsUsedBefore: 2 })]]]);
    const out = lessonNumbersOf({ sequence: new Map(), inPackage: new Map([['s1', 1]]), packages });
    expect(out.get('s1')).toBe(3);
  });

  it('keeps the completed sequence for a student with no package', () => {
    const out = lessonNumbersOf({
      sequence: new Map([['s2', 5]]),
      inPackage: new Map(),
      packages: new Map(),
    });
    expect(out.get('s2')).toBe(5);
  });

  it('falls back to the sequence when the package number is missing', () => {
    const out = lessonNumbersOf({
      sequence: new Map([['s1', 2]]),
      inPackage: new Map(),
      packages: new Map([['s1', [pkg('p1', '2026-11-01')]]]),
    });
    expect(out.get('s1')).toBe(2);
  });
});
