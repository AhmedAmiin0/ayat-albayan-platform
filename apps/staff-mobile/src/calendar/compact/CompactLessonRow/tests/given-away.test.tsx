import { screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { lesson } from '@/today/testing/fixtures';
import { CompactLessonRow } from '@/calendar/compact/CompactLessonRow/CompactLessonRow';

test('a lesson given to somebody else at its hour says so, never that it moved', async () => {
  const given = lesson({ id: 'g', status: 'rescheduled', given_to_stand_in: true });
  await renderWithQuery(<CompactLessonRow lesson={given} />);
  expect(screen.getByText(t.lessons.givenAway.short)).toBeTruthy();
  expect(screen.queryByText(t.enums.lessonStatus.rescheduled)).toBeNull();
});
