import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { dayLabel } from '../../../../lib/time/slots/slot-text';
import { WeekSlots } from './WeekSlots';

const CAIRO = { tz: 'Africa/Cairo', cycle: '24' } as const;
const TUE = '2026-11-17T14:00:00.000Z';
const TUE_LATE = '2026-11-17T16:00:00.000Z';
const WED = '2026-11-18T15:30:00.000Z';
const view = { tz: 'Africa/Cairo', viewer: CAIRO, onPick: jest.fn() };

test('no free start: only the no-slots note', async () => {
  await render(<WeekSlots {...view} slots={[{ starts_at: TUE, conflicts: [1] }]} value={null} />);
  expect(screen.getByText(t.reschedule.noSlots)).toBeTruthy();
  expect(screen.queryByRole('radio')).toBeNull();
});

test("the first day's free starts by default; a clash is left out; a pick is said back", async () => {
  const onPick = jest.fn();
  const slots = [{ starts_at: TUE_LATE, conflicts: [1] }, { starts_at: WED }, { starts_at: TUE }];
  await render(<WeekSlots {...view} slots={slots} value={TUE} onPick={onPick} />);
  expect(
    screen.getByText(t.schedule.zoneNote.replace('{city}', t.tz['Africa/Cairo'])),
  ).toBeTruthy();
  const slot = screen.getByRole('radio', { name: '16:00' });
  expect(slot.props.accessibilityState).toMatchObject({ checked: true });
  expect(screen.queryByRole('radio', { name: '18:00' })).toBeNull();
  await fireEvent.press(slot);
  expect(onPick).toHaveBeenCalledWith(TUE);
});

test("a day pill shows that day's starts", async () => {
  await render(
    <WeekSlots {...view} slots={[{ starts_at: TUE }, { starts_at: WED }]} value={null} />,
  );
  expect(screen.queryByRole('radio', { name: '17:30' })).toBeNull();
  await fireEvent.press(
    screen.getByRole('radio', { name: dayLabel(new Date(WED), 'Africa/Cairo') }),
  );
  expect(screen.getByRole('radio', { name: '17:30' })).toBeTruthy();
  expect(screen.queryByRole('radio', { name: '16:00' })).toBeNull();
});
