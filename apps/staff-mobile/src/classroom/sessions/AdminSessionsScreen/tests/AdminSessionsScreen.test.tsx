import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { dayLabel } from '@/calendar/lib/week';
import { t } from '@ab/mobile-kit';
import { fakeNow } from '@/test/fake-now';
import { renderWithQuery } from '@/test/query';
import { lesson } from '@/today/testing/fixtures';
import { answered, uuidFor } from '@/today/testing/answered';
import { AdminSessionsScreen } from '@/classroom/sessions/AdminSessionsScreen/AdminSessionsScreen';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

afterEach(() => jest.useRealTimers());
beforeEach(() => jest.clearAllMocks());

// 13:10Z: the 16:00 Riyadh lesson is open (now); the 18:00 one is upcoming; the 08:00 one is over.
const rows = [
  lesson({ id: 'now' }),
  lesson({
    id: 'later',
    starts_at: '2026-10-01T15:00:00.000Z',
    ends_at: '2026-10-01T15:45:00.000Z',
  }),
  lesson({ id: 'old', starts_at: '2026-10-01T05:00:00.000Z', ends_at: '2026-10-01T05:45:00.000Z' }),
].map(answered);

async function open() {
  fakeNow(new Date('2026-10-01T13:10:00Z'));
  return renderWithQuery(<AdminSessionsScreen />);
}

test('the day groups its lessons: now, upcoming, ended, each with its count and the actions', async () => {
  mockApi.onRead(() => rows);
  await open();
  expect(
    await screen.findByRole('header', { name: `${t.classroom.admin.groups.now} 1` }),
  ).toBeTruthy();
  expect(
    screen.getByRole('header', { name: `${t.classroom.admin.groups.upcoming} 1` }),
  ).toBeTruthy();
  expect(screen.getByRole('header', { name: `${t.classroom.admin.groups.ended} 1` })).toBeTruthy();
  expect(screen.getAllByRole('button', { name: t.classroom.enter })).toHaveLength(3);
  // the ended lesson's link is past its expiry: nothing to send or copy there
  expect(screen.getAllByRole('button', { name: t.classroom.sendLink })).toHaveLength(2);
  expect(screen.getAllByRole('button', { name: t.classroom.copyLink })).toHaveLength(2);
});

test('«التسجيلات» opens that lesson’s recordings', async () => {
  mockApi.onRead(() => [rows[0]]);
  await open();
  await fireEvent.press(await screen.findByRole('button', { name: t.classroom.recordings.title }));
  expect(router.push).toHaveBeenCalledWith(`/more/live/recordings/${uuidFor('now')}`);
});

test('the day switcher asks for the next day, and «اليوم» comes back', async () => {
  mockApi.onRead(() => []);
  await open();
  expect(await screen.findByText(t.classroom.admin.empty)).toBeTruthy();
  expect(screen.getByRole('header', { name: dayLabel('2026-10-01') })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.schedule.nextDay }));
  expect(await screen.findByRole('header', { name: dayLabel('2026-10-02') })).toBeTruthy();
  await waitFor(() =>
    expect(mockApi.reads().at(-1)).toEqual({
      method: 'GET',
      path: expect.stringContaining('date=2026-10-02'),
    }),
  );
  await fireEvent.press(screen.getByRole('button', { name: t.schedule.today }));
  expect(await screen.findByRole('header', { name: dayLabel('2026-10-01') })).toBeTruthy();
});

test('a failed read with nothing cached shows the error with retry', async () => {
  mockApi.onRead(() => Promise.reject(new Error('offline')));
  await open();
  expect(await screen.findByRole('alert')).toBeTruthy();
  mockApi.onRead(() => rows);
  await fireEvent.press(screen.getByRole('button', { name: t.mobile.retry }));
  expect(
    await screen.findByRole('header', { name: `${t.classroom.admin.groups.now} 1` }),
  ).toBeTruthy();
});
