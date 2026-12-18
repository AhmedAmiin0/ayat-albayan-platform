import { render, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { dayLine } from './picks';
import { PicksList } from './PicksList';

const picks = ['2026-11-01T15:00:00.000Z', '2026-11-03T15:00:00.000Z'];
const R24 = { tz: 'Asia/Riyadh', cycle: '24' } as const;

test('the review lists each picked day at its time, with nothing to press', async () => {
  await render(<PicksList picks={picks} tz="Asia/Riyadh" />);
  expect(screen.getByText(dayLine('2026-11-01T15:00:00.000Z', 'Asia/Riyadh', R24))).toBeTruthy();
  expect(screen.getByText(dayLine('2026-11-03T15:00:00.000Z', 'Asia/Riyadh', R24))).toBeTruthy();
  expect(screen.queryAllByRole('button')).toHaveLength(0);
});

test('no day picked yet: says so', async () => {
  await render(<PicksList picks={[]} tz="Asia/Riyadh" />);
  expect(screen.getByText(t.booking.noDayPicked)).toBeTruthy();
});
