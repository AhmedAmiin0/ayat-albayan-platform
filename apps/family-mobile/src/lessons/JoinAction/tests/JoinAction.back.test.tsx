import { screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { freshQueryClient, renderWithQuery } from '@ab/mobile-kit/testing';
import { lesson, student } from '@/portal/portal.fixtures';
import { JoinAction } from '@/lessons/JoinAction/JoinAction';

const now = new Date('2026-11-15T15:25:00.000Z');
const show = (inMin: number, way_in: 'classroom' | 'none') => {
  const closed = lesson(now, inMin, { status: 'completed', way_in });
  const card = <JoinAction lesson={closed} student={student()} now={now} />;
  return renderWithQuery(card, freshQueryClient());
};

test('a running lesson the other family’s report closed: this child joins again', async () => {
  await show(-10, 'classroom');
  expect(screen.getByRole('button', { name: t.portal.join })).toBeTruthy();
});

test.each([
  ['closed for this child too', -10, 'none' as const],
  ['the lesson’s time is over', -45, 'classroom' as const],
])('%s: the closed line, no button', async (_name, inMin, way) => {
  await show(inMin, way);
  expect(screen.getByText(t.portal.closed)).toBeTruthy();
  expect(screen.queryByRole('button', { name: t.portal.join })).toBeNull();
});
