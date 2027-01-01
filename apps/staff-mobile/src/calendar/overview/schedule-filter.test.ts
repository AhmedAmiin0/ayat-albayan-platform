import { t } from '@ab/mobile-kit';
import {
  ALL_TEACHERS,
  filterChips,
  filterCount,
  teacherPills,
  withTeacher,
} from './schedule-filter';

test('nothing narrowed: no count and no chip', () => {
  expect(filterCount(ALL_TEACHERS)).toBe(0);
  expect(filterChips(ALL_TEACHERS, jest.fn())).toEqual([]);
});

test('each narrowing filter counts once and gets a chip in its own word', () => {
  const filter = { program: 'quran', gender: 'female' } as const;
  expect(filterCount(filter)).toBe(2);
  const chips = filterChips(filter, jest.fn());
  expect(chips.map((c) => c.label)).toEqual([t.enums.program.quran, t.teachers.genderLabel.female]);
});

test('a chip’s clear puts only its own filter back to «all»', () => {
  const onFilter = jest.fn();
  const [, gender] = filterChips({ program: 'quran', gender: 'male' }, onFilter);
  gender?.onClear();
  expect(onFilter).toHaveBeenCalledWith({ program: 'quran', gender: 'all' });
});

describe('the teacher filter', () => {
  const names = new Map([['t2', 'Teacher B']]);

  test('one teacher counts and gets a chip with her name; its clear shows every teacher', () => {
    const onFilter = jest.fn();
    const filter = { program: 'all', gender: 'all', teacher: 't2' } as const;
    expect(filterCount(filter)).toBe(1);
    const [chip] = filterChips(filter, onFilter, names);
    expect(chip?.label).toBe('Teacher B');
    chip?.onClear();
    expect(onFilter).toHaveBeenCalledWith({ program: 'all', gender: 'all' });
  });

  test('the sheet’s teacher pills: every teacher first, then each by name', () => {
    expect(teacherPills([{ id: 't2', name: 'Teacher B' }])).toEqual([
      { value: '', label: t.schedule.allTeachers },
      { value: 't2', label: 'Teacher B' },
    ]);
  });

  test('a teacher pill picks her; «all teachers» drops the teacher filter', () => {
    expect(withTeacher(ALL_TEACHERS, 't2')).toEqual({ ...ALL_TEACHERS, teacher: 't2' });
    expect(withTeacher({ ...ALL_TEACHERS, teacher: 't2' }, '')).toEqual(ALL_TEACHERS);
  });
});
