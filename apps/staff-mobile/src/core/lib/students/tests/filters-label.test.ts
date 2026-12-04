import { t } from '@ab/mobile-kit';
import { filtersButtonLabel } from '@/core/lib/students/student-filters';

const L = t.mobileStudentFile.list;

test('an open panel offers to hide, whatever is on', () => {
  expect(filtersButtonLabel(true, 0)).toBe(L.filtersHide);
  expect(filtersButtonLabel(true, 3)).toBe(L.filtersHide);
});

test('a closed panel counts the filters that are on, else offers to show', () => {
  expect(filtersButtonLabel(false, 2)).toBe(L.active.replace('{n}', '2'));
  expect(filtersButtonLabel(false, 0)).toBe(L.filtersShow);
});
