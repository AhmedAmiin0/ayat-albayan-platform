import { wasAway } from './absence';

test.each([
  [0, false, false],
  [2_999, false, false],
  [3_000, false, true],
  [3_600_000, false, true],
  [3_000, true, false],
  [59_999, true, false],
  [60_000, true, true],
])('%i ms away, one of the phone’s boxes up: %s → away for real: %s', (ms, box, real) => {
  expect(wasAway({ ms, box })).toBe(real);
});
