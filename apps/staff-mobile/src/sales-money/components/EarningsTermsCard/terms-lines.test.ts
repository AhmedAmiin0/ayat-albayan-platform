import { ASSISTANT } from '@ab/shared/testing';
import { termsLines } from './terms-lines';

const both = ASSISTANT.terms;

test('no terms show only the no-terms line', () => {
  expect(termsLines(null)).toEqual({
    none: true,
    salary: null,
    commission: null,
    commissionNote: null,
    noCommission: false,
  });
});

test('salary and commission show both lines and the commission note', () => {
  const lines = termsLines(both);
  expect(lines.none).toBe(false);
  expect(lines.salary).not.toBeNull();
  expect(lines.commission).not.toBeNull();
  expect(lines.commissionNote).not.toBeNull();
  expect(lines.noCommission).toBe(false);
});

test('a salary without commission says there is no commission', () => {
  const lines = termsLines({ ...both, commission: null });
  expect(lines.commission).toBeNull();
  expect(lines.noCommission).toBe(true);
});

test('a commission without salary has no salary line', () => {
  const lines = termsLines({ ...both, salary: null });
  expect(lines.salary).toBeNull();
  expect(lines.none).toBe(false);
  expect(lines.noCommission).toBe(false);
});
