import { wasAway } from './absence';

test.each([
  [0, 0, false],
  [0, 2_999, false],
  [0, 3_000, true],
  [0, 3_600_000, true],
  [3_000, 0, false],
  [59_999, 0, false],
  [60_000, 0, true],
  [5_000, 2_999, false],
  [5_000, 3_000, true],
  [58_000, 2_000, true],
])('%i ms behind one of the phone’s boxes, then %i ms out → away for real: %s', (...c) => {
  const [box, out, real] = c;
  expect(wasAway({ box, out })).toBe(real);
});
