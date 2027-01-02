import { describe, expect, it } from 'vitest';
import { leftToBook } from '@/modules/teaching/booking/core/course-count';

const pkg = (id: string, left: number) => ({ id, left });
const ofOne = (left: number, ahead: number) =>
  leftToBook({ packages: [pkg('new', left)], id: 'new', ahead });

// R-SCH-13: what the package has left, without the lessons ahead that it will pay for.
describe('leftToBook', () => {
  it('8 lessons, 6 of them on a shared course ahead: 2', () => {
    expect(ofOne(8, 6)).toBe(2);
  });

  it('2 held, then taken off: 6', () => {
    expect(ofOne(6, 0)).toBe(6);
  });

  it('all 8 ahead, or more than the package has: none, never below', () => {
    expect([ofOne(8, 8), ofOne(8, 10), ofOne(-1, 0)]).toEqual([0, 0, 0]);
  });

  it('the earlier package pays first: a renewal bought early keeps its own', () => {
    const packages = [pkg('old', 6), pkg('new', 8)];
    expect(leftToBook({ packages, id: 'new', ahead: 6 })).toBe(8);
    expect(leftToBook({ packages, id: 'new', ahead: 9 })).toBe(5);
    expect(leftToBook({ packages, id: 'old', ahead: 9 })).toBe(0);
  });

  it('an overdrawn earlier package takes nothing more, and gives nothing back', () => {
    expect(leftToBook({ packages: [pkg('old', -2), pkg('new', 8)], id: 'new', ahead: 3 })).toBe(5);
  });
});
