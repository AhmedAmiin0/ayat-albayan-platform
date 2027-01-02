import { screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { lesson } from '@/today/testing/fixtures';
import { AgendaLessonRow } from '@/calendar/agenda/AgendaLessonRow/AgendaLessonRow';

test('a lesson given to somebody else at its hour: the chip and the spoken row say so', async () => {
  const given = lesson({ id: 'g', status: 'rescheduled', given_to_stand_in: true });
  await renderWithQuery(
    <AgendaLessonRow lesson={given} onReschedule={jest.fn()} onOpen={jest.fn()} />,
  );
  expect(screen.getByText(t.lessons.givenAway.short)).toBeTruthy();
  expect(screen.getByHintText(new RegExp(t.lessons.givenAway.full))).toBeTruthy();
  expect(screen.queryByText(t.enums.lessonStatus.rescheduled)).toBeNull();
});
