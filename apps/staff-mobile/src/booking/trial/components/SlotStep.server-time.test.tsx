import { learnServerTime } from '@ab/client-core';
import { byPath, mockCall } from '@ab/testing/mock-call';
import { screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { maryam } from '@/booking/testing/fixtures';
import { fakeBookingApi } from '@/booking/testing/test-utils';
import { renderWithQuery } from '@/test/query';
import { SlotStep } from './SlotStep';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

// The device runs two days behind the API.
const DEVICE = new Date('2026-10-03T12:00:30.000Z');
const SERVER = new Date('2026-10-05T12:00:30.000Z');

async function slotsFrom(): Promise<string | null> {
  await renderWithQuery(<SlotStep teacherId={maryam.id} tz="Asia/Riyadh" durationMin={45} />);
  await screen.findByText(t.booking.pickTime, { exact: false });
  const path = mockApi.reads().find((r) => r.path.startsWith('/booking/slots'))?.path ?? '';
  // To the minute: the clock moves a few ms while the screen renders (mid-minute instants).
  return new URLSearchParams(path.split('?')[1]).get('from')?.slice(0, 16) ?? null;
}

beforeEach(() => {
  jest.useFakeTimers({ now: DEVICE, advanceTimers: true });
  mockApi.clear();
  mockApi.onRead(byPath(fakeBookingApi().fetch));
});
afterEach(() => {
  learnServerTime(DEVICE.toUTCString(), Date.now());
  jest.useRealTimers();
});

test('a device clock two days behind still asks for slots from the server now', async () => {
  learnServerTime(SERVER.toUTCString(), Date.now());
  expect(await slotsFrom()).toBe(SERVER.toISOString().slice(0, 16));
});

test('with no skew it asks from the device now', async () => {
  expect(await slotsFrom()).toBe(DEVICE.toISOString().slice(0, 16));
});
