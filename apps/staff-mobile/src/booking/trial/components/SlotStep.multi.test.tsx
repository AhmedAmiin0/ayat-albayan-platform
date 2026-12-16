import { deviceNowMs, learnServerTime } from '@ab/client-core';
import { fireEvent, screen } from '@testing-library/react-native';
import { pickProgress } from '@ab/schedule';
import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { maryam, slot, SUN_17, TUE_17 } from '@/booking/testing/fixtures';
import { SlotStep } from './SlotStep';
import { fakeBookingApi } from '@/booking/testing/test-utils';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

/** Sunday 4 Oct 2026, 19:00 Riyadh: another time on Sunday. */
const SUN_19 = '2026-10-04T16:00:00.000Z';
const onNext = jest.fn();
const seen: string[][] = [];

function Harness({ need, from }: { need?: number; from?: string }) {
  const [picks, setPicks] = useState<string[]>([]);
  return (
    <SlotStep
      teacherId={maryam.id}
      tz="Asia/Riyadh"
      durationMin={45}
      {...(from ? { from } : {})}
      multi={{
        picks,
        onChange: (next) => {
          seen.push(next);
          setPicks(next);
        },
        onNext,
        ...(need ? { need } : {}),
      }}
    />
  );
}

const box = (name: string) => screen.findByRole('checkbox', { name });
const nextDisabled = () =>
  screen.getByRole('button', { name: t.booking.next }).props.accessibilityState?.disabled === true;

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
  seen.length = 0;
  const api = fakeBookingApi();
  api.api.slots = [slot(SUN_17), slot(SUN_19), slot(TUE_17)];
  mockApi.onRead(byPath(api.fetch));
});
afterEach(() => {
  learnServerTime(new Date(deviceNowMs()).toUTCString(), deviceNowMs());
  jest.useRealTimers();
});

test('toggles one time per family-tz weekday: another time that day replaces it, the same one removes it', async () => {
  await renderWithQuery(<Harness />);
  expect(screen.getByText(t.booking.pickDayTimes, { exact: false })).toBeTruthy();
  expect(nextDisabled()).toBe(true);
  const [sun17] = await screen.findAllByRole('checkbox', { name: '17:00' });
  if (!sun17) throw new Error('no Sunday 17:00');
  await fireEvent.press(sun17);
  await fireEvent.press(await box('19:00'));
  expect(seen.at(-1)).toEqual([SUN_19]); // Sunday 19:00 replaced Sunday 17:00
  const tue = screen.getAllByRole('checkbox', { name: '17:00' })[1];
  if (!tue) throw new Error('no Tuesday 17:00');
  await fireEvent.press(tue);
  expect(seen.at(-1)).toEqual([SUN_19, TUE_17]);
  expect(screen.getByRole('checkbox', { name: '19:00', checked: true })).toBeTruthy();
  await fireEvent.press(await box('19:00'));
  expect(seen.at(-1)).toEqual([TUE_17]);
  await fireEvent.press(screen.getByRole('button', { name: t.booking.next }));
  expect(onNext).toHaveBeenCalledTimes(1);
});

test('«احذف الأحد» unpicks a day from the list', async () => {
  await renderWithQuery(<Harness />);
  await fireEvent.press(await box('19:00'));
  await fireEvent.press(
    screen.getByRole('button', {
      name: t.booking.removeDay.replace('{day}', t.enums.weekday['0']),
    }),
  );
  expect(seen.at(-1)).toEqual([]);
  expect(screen.getByText(t.booking.noDayPicked)).toBeTruthy();
});

test('a course needs exactly n days: «التالي» waits for them', async () => {
  await renderWithQuery(<Harness need={2} />);
  expect(screen.getByText(t.booking.pickNDays.two)).toBeTruthy();
  await fireEvent.press(await box('19:00'));
  expect(nextDisabled()).toBe(true);
  expect(screen.getByText(pickProgress(t.booking, 1, 2) ?? '')).toBeTruthy();
  const tue = screen.getAllByRole('checkbox', { name: '17:00' })[1];
  if (!tue) throw new Error('no Tuesday 17:00');
  await fireEvent.press(tue);
  expect(nextDisabled()).toBe(false);
  expect(screen.queryByText(pickProgress(t.booking, 1, 2) ?? '')).toBeNull();
});

test('one day too many says how many to remove', async () => {
  await renderWithQuery(<Harness need={1} />);
  await fireEvent.press(await box('19:00'));
  const tue = screen.getAllByRole('checkbox', { name: '17:00' })[1];
  if (!tue) throw new Error('no Tuesday 17:00');
  await fireEvent.press(tue);
  expect(screen.getByText(pickProgress(t.booking, 2, 1) ?? '')).toBeTruthy();
  expect(nextDisabled()).toBe(true);
});

test('a later `from` opens the window there, 7 days on', async () => {
  const from = '2099-01-01T21:00:00.000Z';
  await renderWithQuery(<Harness need={2} from={from} />);
  await box('19:00');
  const path = mockApi
    .reads()
    .map((r): [string] => [r.path])
    .map((c: unknown[]) => String(c[0]))
    .find((p) => p.includes('/slots'));
  expect(path).toContain(`from=${encodeURIComponent(from)}`);
  expect(path).toContain(`to=${encodeURIComponent('2099-01-08T21:00:00.000Z')}`);
});

test('a phone two days behind asks for slots from the server now (docs/57 R16)', async () => {
  jest.useFakeTimers({ now: new Date('2026-10-03T12:00:30.000Z'), advanceTimers: true });
  learnServerTime('Mon, 05 Oct 2026 12:00:30 GMT', deviceNowMs());
  await renderWithQuery(<Harness need={2} />);
  await box('19:00');
  const path = mockApi.reads().find((r) => r.path.startsWith('/booking/slots'))?.path ?? '';
  // To the minute: the clock moves a few ms while the screen renders.
  expect(new URLSearchParams(path.split('?')[1]).get('from')?.slice(0, 16)).toBe(
    '2026-10-05T12:00',
  );
});
