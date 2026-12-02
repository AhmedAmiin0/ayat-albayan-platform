import { describe, expect, it } from 'vitest';
import { spansOverlap } from '../conflicts';

const at = (minute: number) => new Date(Date.UTC(2026, 9, 4, 14, minute));
const span = (from: number, to: number) => ({ starts_at: at(from), ends_at: at(to) });
const A = span(0, 45);

const cases = [
  { name: 'touching end to start', b: span(45, 90), clash: false },
  { name: 'touching start to end', b: span(-45, 0), clash: false },
  { name: 'apart', b: span(60, 90), clash: false },
  { name: 'partly over the end', b: span(30, 75), clash: true },
  { name: 'partly over the start', b: span(-15, 15), clash: true },
  { name: 'nested inside', b: span(10, 20), clash: true },
  { name: 'wrapping around', b: span(-10, 60), clash: true },
  { name: 'equal', b: span(0, 45), clash: true },
  { name: 'zero length inside', b: span(20, 20), clash: true },
  { name: 'zero length at the start', b: span(0, 0), clash: false },
  { name: 'zero length at the end', b: span(45, 45), clash: false },
];

describe('spansOverlap (R-SCH-04)', () => {
  it.each(cases)('$name → $clash, in either order', ({ b, clash }) => {
    expect(spansOverlap(A, b)).toBe(clash);
    expect(spansOverlap(b, A)).toBe(clash);
  });

  it('two zero-length spans at one instant do not clash', () => {
    expect(spansOverlap(span(5, 5), span(5, 5))).toBe(false);
  });
});
