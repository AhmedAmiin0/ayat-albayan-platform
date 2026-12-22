import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { MeetingsScreen } from '@/meetings/screens/MeetingsScreen/MeetingsScreen';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const mockApiFetch = jest.fn();
const mockApiSend = jest.fn();
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
  useSegments: () => ['(tabs)'],
}));
const mockApi = mockCall();
mockApi.onRead(byPath((...args: unknown[]) => mockApiFetch(...args)));
mockApi.onWrite(bySend((...args: unknown[]) => mockApiSend(...args)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const L = t.meetings.internal;
const base = {
  created_by: 'u1',
  created_at: '2026-10-05T11:30:00.000Z',
  ends_at: null,
  starts_at: null,
  planned_end_at: null,
  cancelled_at: null,
  window: null,
  invitees_count: 0,
  my_invite: null,
};
const JOIN = { url: 'wss://lk', token: 'tok', room: 'meeting-x', role: 'admin' };
const mine = {
  ...base,
  id: 'm1',
  title: 'اجتماع الإدارة',
  state: 'open',
  can_manage: true,
  can_join: true,
};
const others = {
  ...base,
  id: 'm2',
  title: 'اجتماع المعلمين',
  state: 'open',
  can_manage: false,
  can_join: true,
};
const over = {
  ...base,
  id: 'm3',
  title: 'اجتماع قديم',
  state: 'ended',
  can_manage: true,
  can_join: false,
};
let openURL: jest.SpyInstance;
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

beforeEach(() => {
  jest.clearAllMocks();
  mockApiFetch.mockResolvedValue([mine, others, over]);
  openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
});

test('creating: optional title, then the link to share and «ادخل الاجتماع»', async () => {
  mockApiSend
    .mockResolvedValueOnce({ id: 'm9', url: 'https://app/m/new', invitees: [], replayed: false })
    .mockResolvedValue(JOIN);
  await renderWithQuery(<MeetingsScreen />);
  await screen.findByText('اجتماع الإدارة');
  await press(t.meetings.new);
  await fireEvent.changeText(screen.getByLabelText(L.title), '  لقاء الصباح ');
  await press(L.create);
  expect(await screen.findByText(L.ready)).toBeTruthy();
  expect(mockApiSend).toHaveBeenCalledWith('POST', '/meetings', {
    title: 'لقاء الصباح',
    clientRequestId: expect.any(String),
  });
  await fireEvent.press(screen.getAllByRole('button', { name: L.enter })[0] as never);
  await waitFor(() =>
    expect(openURL).toHaveBeenCalledWith('https://app.ayatalbayan.com/meeting/m9'),
  );
});

test('a failed create keeps the form and shows the error', async () => {
  mockApiSend.mockRejectedValue(new Error('x'));
  await renderWithQuery(<MeetingsScreen />);
  await screen.findByText('اجتماع الإدارة');
  await press(t.meetings.new);
  await press(L.create);
  expect(await screen.findByText(L.error)).toBeTruthy();
  expect(screen.getByLabelText(L.title)).toBeTruthy();
});

test('empty and failed lists have their own states', async () => {
  mockApiFetch.mockResolvedValue([]);
  const first = await renderWithQuery(<MeetingsScreen />);
  expect(await screen.findByText(L.empty)).toBeTruthy();
  await first.unmount();
  mockApiFetch.mockRejectedValue(new Error('x'));
  await renderWithQuery(<MeetingsScreen />);
  expect(await screen.findByRole('alert')).toBeTruthy();
});

test('the keyboard never hides the title or «إنشاء»: the screen scrolls them into view', async () => {
  await renderWithQuery(<MeetingsScreen />);
  await screen.findByText('اجتماع الإدارة');
  expect(screen.getByTestId('form-scroll').props.bottomOffset).toBeGreaterThan(0);
});
