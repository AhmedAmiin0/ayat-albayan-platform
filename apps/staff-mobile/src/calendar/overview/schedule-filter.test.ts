import { t } from '@ab/mobile-kit';
import { ALL_TEACHERS, filterChips, filterCount } from './schedule-filter';

test('nothing narrowed: no count and no chip', () => {
  expect(filterCount(ALL_TEACHERS)).toBe(0);
  expect(filterChips(ALL_TEACHERS, jest.fn())).toEqual([]);
});

test('each narrowing filter counts once and gets a chip in its own word', () => {
  const filter = { program: 'quran', gender: 'female' } as const;
  expect(filterCount(filter)).toBe(2);
  const chips = filterChips(filter, jest.fn());
  expect(chips.map((c) => c.label)).toEqual([
    t.enums.program.quran,
    t.teachers.genderLabel.female,
  ]);
});

test('a chip’s clear puts only its own filter back to «all»', () => {
  const onFilter = jest.fn();
  const [, gender] = filterChips({ program: 'quran', gender: 'male' }, onFilter);
  gender?.onClear();
  expect(onFilter).toHaveBeenCalledWith({ program: 'quran', gender: 'all' });
});
