import { deviceNowMs, learnServerTime } from '@ab/client-core';
import { fireEvent, screen } from '@testing-library/react-native';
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

/** Sunday 4 Oct 2026, 19:00 Riyadh. */
const SUN_19 = '2026-10-04T16:00:00.000Z';
const onPick = jest.fn();

const renderStep = (from?: string) =>
  renderWithQuery(
    <SlotStep
      teacherId={maryam.id}
      tz="Asia/Riyadh"
      durationMin={45}
      {...(from ? { from } : {})}
      onPick={onPick}
    />,
  );

const slotsPath = () =>
  mockApi.reads().find((read) => read.path.startsWith('/booking/slots'))?.path ?? '';
const asked = (key: string) => new URLSearchParams(slotsPath().split('?')[1]).get(key);

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
  const api = fakeBookingApi();
  api.api.slots = [slot(SUN_17), slot(SUN_19), slot(TUE_17)];
  mockApi.onRead(byPath(api.fetch));
});
afterEach(() => {
  learnServerTime(new Date(deviceNowMs()).toUTCString(), deviceNowMs());
  jest.useRealTimers();
});

test('one tap picks that start', async () => {
  await renderStep();
  await fireEvent.press(await screen.findByRole('button', { name: /^19:00/ }));
  expect(onPick).toHaveBeenCalledWith(SUN_19);
});

test('a later `from` opens the window there, 7 days on', async () => {
  await renderStep('2099-01-01T21:00:00.000Z');
  await screen.findByRole('button', { name: /^19:00/ });
  expect(asked('from')).toBe('2099-01-01T21:00:00.000Z');
  expect(asked('to')).toBe('2099-01-08T21:00:00.000Z');
});

test('a phone two days behind asks for slots from the server now (docs/57 R16)', async () => {
  jest.useFakeTimers({ now: new Date('2026-10-03T12:00:30.000Z'), advanceTimers: true });
  learnServerTime('Mon, 05 Oct 2026 12:00:30 GMT', deviceNowMs());
  await renderStep();
  await screen.findByRole('button', { name: /^19:00/ });
  // To the minute: the clock moves a few ms while the screen renders.
  expect(asked('from')?.slice(0, 16)).toBe('2026-10-05T12:00');
});
