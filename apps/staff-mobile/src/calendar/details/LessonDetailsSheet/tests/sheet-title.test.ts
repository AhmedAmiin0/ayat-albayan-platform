import { t } from '@ab/mobile-kit';
import { pending } from '@/today/testing/fixtures';
import { sheetTitle } from '@/calendar/details/LessonDetailsSheet/sheet-title';

test('a closed sheet has no title', () => {
  expect(sheetTitle(null)).toBe('');
});

test('the title lists every student by name', () => {
  const names = pending.students.map((s) => s.name).join(t.common.listSeparator);
  expect(sheetTitle(pending)).toBe(names);
});
