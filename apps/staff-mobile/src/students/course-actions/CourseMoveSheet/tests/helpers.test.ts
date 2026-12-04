import { teacherChangeCalls, timesChangeCalls } from '@/students/course-actions/move-calls';
import {
  moveCallsFor,
  pickedOf,
  readyFlow,
} from '@/students/course-actions/CourseMoveSheet/move-sheet.helpers';

jest.mock('@/students/course-actions/move-calls', () => ({
  teacherChangeCalls: jest.fn(() => 'teacher-calls'),
  timesChangeCalls: jest.fn(() => 'times-calls'),
}));

const pick = { teacherId: 't2', keep: true, lines: ['a'] };

test('moveCallsFor: a picked teacher moves to that teacher, else the times change', () => {
  expect(moveCallsFor('s1', pick)).toBe('teacher-calls');
  expect(teacherChangeCalls).toHaveBeenCalledWith('s1', 't2');
  expect(moveCallsFor('s1', null)).toBe('times-calls');
  expect(timesChangeCalls).toHaveBeenCalledWith('s1');
});

test('pickedOf: the pick fields, or none before a pick', () => {
  expect(pickedOf(pick)).toEqual({ teacherId: 't2', review: true, lines: ['a'] });
  expect(pickedOf(null)).toEqual({ teacherId: undefined, review: undefined, lines: undefined });
});

test('readyFlow: times open at once, a teacher change only after a pick', () => {
  const data = { id: 'v' };
  expect(readyFlow(data, 'times', null)).toBe(data);
  expect(readyFlow(data, 'teacher', null)).toBeNull();
  expect(readyFlow(data, 'teacher', pick)).toBe(data);
  expect(readyFlow(undefined, 'times', pick)).toBeNull();
});
