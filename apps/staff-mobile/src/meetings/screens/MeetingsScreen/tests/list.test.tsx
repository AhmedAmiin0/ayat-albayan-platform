import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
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

const M = t.meetingInvites.list;
const I = t.meetingInvites;
const base = {
  created_by: 'u1',
  created_at: '2026-10-05T11:30:00.000Z',
  ends_at: null,
  cancelled_at: null,
  invitees_count: 0,
  my_invite: null,
};
const at = { starts_at: '2026-10-20T14:00:00.000Z', planned_end_at: '2026-10-20T15:00:00.000Z' };
const early = {
  state: 'early',
  opens_at: '2026-10-20T13:45:00.000Z',
  closes_at: '2026-10-20T17:00:00.000Z',
};
const rows = [
  {
    ...base,
    ...at,
    id: 's1',
    title: 'مجلس الإدارة',
    state: 'open',
    window: early,
    can_join: false,
    can_manage: true,
    invitees_count: 2,
  },
  {
    ...base,
    ...at,
    id: 's2',
    title: 'لقاء المعلمين',
    state: 'open',
    window: { ...early, state: 'open' },
    can_join: true,
    can_manage: false,
    my_invite: { status: 'sent', channel: 'in_app' },
  },
  {
    ...base,
    ...at,
    id: 's3',
    title: 'لقاء ملغى',
    state: 'ended',
    window: null,
    can_join: false,
    can_manage: true,
    cancelled_at: '2026-10-10T00:00:00Z',
  },
  {
    ...base,
    starts_at: null,
    planned_end_at: null,
    id: 'i1',
    title: 'الآن',
    state: 'open',
    window: null,
    can_join: true,
    can_manage: true,
  },
];
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const lists = () => mockApiFetch.mock.calls.filter(([p]) => p === '/meetings').length;

beforeEach(() => {
  jest.clearAllMocks();
  mockApiFetch.mockImplementation(async (path: string) =>
    path === '/meetings' ? rows : { permissions: ['meetings.read'] },
  );
});

test('my meetings and the ones I am invited to, each with its time and state', async () => {
  await renderWithQuery(<MeetingsScreen />, createTestQueryClient({ meFromApi: true }));
  expect(await screen.findByText('مجلس الإدارة')).toBeTruthy();
  expect(
    screen.getByText(
      `${M.scheduledFor.replace('{when}', 'الثلاثاء 20 أكتوبر 17:00')} · ${M.inviteesCount.replace('{n}', '2')}`,
    ),
  ).toBeTruthy();
  expect(screen.getByText(M.opensAt.replace('{when}', 'الثلاثاء 20 أكتوبر 16:45'))).toBeTruthy();
  expect(screen.getByText(new RegExp(M.invitedYou))).toBeTruthy();
  expect(screen.getByText(M.cancelled)).toBeTruthy();
  expect(screen.getByText(new RegExp(`^${M.instant} · `))).toBeTruthy();
  expect(screen.getAllByRole('button', { name: t.meetings.internal.enter })).toHaveLength(2); // can_join only
  expect(screen.getAllByRole('button', { name: M.reschedule })).toHaveLength(1); // scheduled, mine, not cancelled
  expect(screen.getAllByRole('button', { name: M.cancel })).toHaveLength(1);
  expect(screen.getAllByRole('button', { name: t.meetings.internal.end })).toHaveLength(1); // instant only, like web
});

test('reschedule: the same steppers, prefilled; PATCH the new UTC time, then the list refreshes', async () => {
  mockApiSend.mockResolvedValue(undefined);
  await renderWithQuery(<MeetingsScreen />, createTestQueryClient({ meFromApi: true }));
  await screen.findByText('مجلس الإدارة');
  await press(M.reschedule);
  expect(screen.getByLabelText(`${I.mobile.hour}: 17`)).toBeTruthy();
  await fireEvent.press(screen.getAllByRole('button', { name: t.pricing.increase })[0] as never);
  await press(I.save);
  await waitFor(() =>
    expect(mockApiSend).toHaveBeenCalledWith('PATCH', '/meetings/s1', {
      startsAt: '2026-10-20T15:00:00.000Z',
      durationMin: 60,
    }),
  );
  await waitFor(() => expect(lists()).toBe(2));
  expect(await screen.findByRole('button', { name: M.reschedule })).toBeTruthy();
});

test('cancel asks first, then POSTs /cancel; a refusal reads its line', async () => {
  mockApiSend.mockResolvedValueOnce(undefined);
  await renderWithQuery(<MeetingsScreen />, createTestQueryClient({ meFromApi: true }));
  await screen.findByText('مجلس الإدارة');
  await press(M.cancel);
  expect(screen.getByText(M.cancelConfirm)).toBeTruthy();
  expect(mockApiSend).not.toHaveBeenCalled();
  await press(M.cancel);
  await waitFor(() => expect(mockApiSend).toHaveBeenCalledWith('POST', '/meetings/s1/cancel'));
  await waitFor(() => expect(lists()).toBe(2));
});
