import { excludeParams } from '@/booking/trial/components/SlotStep/exclude-params';

test('no exclusion asks for every busy start', () => {
  expect(excludeParams(undefined)).toEqual({});
});

test('a trial that moves frees its own lesson', () => {
  expect(excludeParams(undefined, 'l1')).toEqual({ excludeLessonId: 'l1' });
});

test("a course that moves frees its students' own lessons", () => {
  const exclude = { course: 'c1', studentIds: ['s1', 's2'] };
  expect(excludeParams(exclude, 'l1')).toEqual({
    studentIds: 's1,s2',
    excludeCourse: 'c1',
    excludeLessonId: 'l1',
  });
});
