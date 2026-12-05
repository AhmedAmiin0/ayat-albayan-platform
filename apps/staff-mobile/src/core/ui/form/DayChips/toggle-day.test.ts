import { toggleDay } from './toggle-day';

test('a new day joins in order', () => {
  expect(toggleDay([0, 4], 2)).toEqual([0, 2, 4]);
});

test('a picked day leaves', () => {
  expect(toggleDay([0, 2, 4], 2)).toEqual([0, 4]);
});

test('the first day picks alone', () => {
  expect(toggleDay([], 6)).toEqual([6]);
});
