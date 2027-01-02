import { ApiError } from '@ab/client-core';
import { mockCall } from '@ab/testing/mock-call';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { t } from '@ab/mobile-kit';
import { MyPapersScreen } from '@/account/staff';
import {
  identityPaper,
  IDENTITY,
  myPapers,
  PAPER_ID,
} from '@/account/staff/testing/papers.fixture';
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
const URL = 'https://files.example.test/paper?signed=1';
const openUrl = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
const row = () => screen.getByRole('button', { name: /الهوية/ });

async function show() {
  const client = createTestQueryClient();
  seedPublicConfig(client, { hr_enabled: true, hr_staff_file_enabled: true });
  mockApi.answer('GET', PATH, myPapers([identityPaper()]));
  await renderWithQuery(<MyPapersScreen home="/more/account" />, client);
  await screen.findByText(IDENTITY.name_ar);
  return client;
}

beforeEach(() => {
  openUrl.mockClear();
  mockApi.reset();
});

test('each press asks for a new address and opens it; the phone keeps none', async () => {
  mockApi.answer('POST', `${PATH}/${PAPER_ID}/open`, { url: URL });
  const client = await show();
  expect(row().props.accessibilityHint).toBe(M.open.replace('{kind}', 'الهوية'));
  await fireEvent.press(row());
  await act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
  await fireEvent.press(row());
  await act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
  expect(openUrl.mock.calls).toEqual([[URL], [URL]]);
  expect(mockApi.writes()).toHaveLength(2);
  const kept = client.getMutationCache().getAll();
  expect(JSON.stringify(kept.map((m) => m.state.data))).not.toContain(URL);
});

test('while it opens a second press does nothing', async () => {
  mockApi.onWrite(() => new Promise(() => undefined));
  await show();
  await fireEvent.press(row());
  expect(await screen.findByText(M.opening)).toBeTruthy();
  await fireEvent.press(row());
  expect(mockApi.writes()).toHaveLength(1);
});

test('the office deleted it meanwhile: it says so and the list is read again', async () => {
  mockApi.onWrite(() => Promise.reject(new ApiError(404, { code: 'not_found' })));
  await show();
  mockApi.answer('GET', PATH, myPapers([]));
  await fireEvent.press(row());
  expect(await screen.findByText(M.gone)).toBeTruthy();
  expect(await screen.findByText(M.empty)).toBeTruthy();
  expect(openUrl).not.toHaveBeenCalled();
});

test('any other failure: the paper stays and can be pressed again', async () => {
  mockApi.onWrite(() => Promise.reject(new TypeError('Network request failed')));
  await show();
  await fireEvent.press(row());
  expect(await screen.findByText(M.openFailed)).toBeTruthy();
  expect(row()).toBeTruthy();
});
