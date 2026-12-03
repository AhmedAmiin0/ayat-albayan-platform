import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { MonthFilter } from '@/finance/shared/MonthFilter';
import { fakeNow } from '@/test/fake-now';

const L = t.assistants.ledger;
const arrow = t.mobileFinance.month;

const draw = async (month: string, latest = '2026-07') => {
  const onChange = jest.fn();
  await render(<MonthFilter month={month} latest={latest} onChange={onChange} />);
  return onChange;
};

test('every month by default: «كل الأشهر» selected and no month to step through', async () => {
  await draw('');
  expect(screen.getByRole('tab', { name: L.allMonths })).toBeSelected();
  expect(screen.queryByRole('button', { name: arrow.prev })).toBeNull();
});

test('«شهر محدد» starts from the latest month it is given, not the device clock', async () => {
  const onChange = await draw('');
  await fireEvent.press(screen.getByRole('tab', { name: t.mobileSalesMoney.oneMonth }));
  expect(onChange).toHaveBeenCalledWith('2026-07');
});

test('one month: its pill selected, the arrows step to the month before', async () => {
  const onChange = await draw('2026-03');
  expect(screen.getByRole('tab', { name: t.mobileSalesMoney.oneMonth })).toBeSelected();
  await fireEvent.press(screen.getByRole('button', { name: arrow.prev }));
  expect(onChange).toHaveBeenCalledWith('2026-02');
});

test('back to «كل الأشهر» clears the month', async () => {
  const onChange = await draw('2026-03');
  await fireEvent.press(screen.getByRole('tab', { name: L.allMonths }));
  expect(onChange).toHaveBeenCalledWith('');
});

describe("the newest month is the server's latest, never the device clock", () => {
  afterEach(() => jest.useRealTimers());

  test('at latest the next arrow is disabled while the device clock is months later', async () => {
    fakeNow(new Date('2026-12-15T10:00:00Z'));
    const onChange = await draw('2026-07');
    const next = screen.getByRole('button', { name: arrow.next });
    expect(next).toBeDisabled();
    await fireEvent.press(next);
    expect(onChange).not.toHaveBeenCalled();
  });

  test('a month before latest steps to latest even when the device clock is behind', async () => {
    fakeNow(new Date('2026-06-15T10:00:00Z'));
    const onChange = await draw('2026-06');
    await fireEvent.press(screen.getByRole('button', { name: arrow.next }));
    expect(onChange).toHaveBeenCalledWith('2026-07');
  });
});
