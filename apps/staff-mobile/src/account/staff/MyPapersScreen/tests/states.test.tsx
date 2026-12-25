import { ApiError, invalidateKeys, staffKeys } from '@ab/client-core';
import { mockCall } from '@ab/testing/mock-call';
import { dehydrate } from '@tanstack/react-query';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { persistOptions, t } from '@ab/mobile-kit';
import { MyPapersScreen } from '@/account/staff';
import { identityPaper, IDENTITY, myPapers } from '@/account/staff/testing/papers.fixture';
import { createTestQueryClient, renderWithQuery, seedPublicConfig } from '@/test/query';

const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canDismiss: jest.fn(() => false), replace: jest.fn() },
}));

const M = t.hr.phone.papers;
const PATH = '/hr/me/papers';
const ON = { hr_enabled: true, hr_staff_file_enabled: true };

/** TanStack Query tells the screen a tick after a read starts. */
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

async function show(switches: Partial<typeof ON> = {}) {
  const client = createTestQueryClient();
  seedPublicConfig(client, { ...ON, ...switches });
  await renderWithQuery(<MyPapersScreen home="/more/account" />, client);
  await act(tick);
  return client;
}

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
});

test.each([{ hr_enabled: false }, { hr_staff_file_enabled: false }])(
  'switched off (%j), as from an old notice: it says so and asks nothing',
  async (switches) => {
    await show(switches);
    expect(screen.getByText(M.off)).toBeTruthy();
    expect(mockApi.requests()).toHaveLength(0);
    expect(screen.queryByRole('button', { name: M.add })).toBeNull();
  },
);

test.each([
  ['hr_part_off', M.off],
  ['not_found', M.none],
])('404 %s: it says «%s»', async (code, words) => {
  mockApi.onRead(() => Promise.reject(new ApiError(404, { code })));
  await show();
  expect(screen.getByText(words)).toBeTruthy();
});

test('loading, then a failure offers another try and the papers come', async () => {
  let refuse: (error: Error) => void = () => undefined;
  mockApi.onRead(() => new Promise((_resolve, reject) => (refuse = reject)));
  await show();
  expect(screen.getByLabelText(t.common.loading)).toBeTruthy();
  await act(async () => refuse(new TypeError('Network request failed')));
  expect(await screen.findByText(t.common.loadFailed)).toBeTruthy();
  mockApi.onRead(() => myPapers([identityPaper()]));
  await fireEvent.press(screen.getByRole('button', { name: t.mobile.retry }));
  expect(await screen.findByText(IDENTITY.name_ar)).toBeTruthy();
});

test('nothing of a paper goes into the cache the phone saves', async () => {
  mockApi.answer('GET', PATH, myPapers([identityPaper()]));
  const client = await show();
  await screen.findByText(IDENTITY.name_ar);
  const saved = JSON.stringify(dehydrate(client, persistOptions.dehydrateOptions));
  expect(saved).toContain('settings');
  expect(saved).not.toContain('/hr/me');
  expect(saved).not.toContain(IDENTITY.name_ar);
});

test('a read nobody pulled for never shows the pull spinner; the person’s own pull does', async () => {
  const pull = () => screen.getByTestId('refresh-page').props.refreshControl.props;
  mockApi.answer('GET', PATH, myPapers([identityPaper()]));
  const client = await show();
  mockApi.answer('GET', PATH, new Promise(() => undefined));
  void invalidateKeys(client, [staffKeys.me()]);
  await act(tick);
  expect(mockApi.reads()).toHaveLength(2);
  expect(pull().refreshing).toBe(false);
  await act(async () => pull().onRefresh());
  expect(pull().refreshing).toBe(true);
});
