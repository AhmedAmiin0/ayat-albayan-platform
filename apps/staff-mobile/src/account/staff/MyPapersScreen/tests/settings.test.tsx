import { mockCall } from '@ab/testing/mock-call';
import { PUBLIC_SETTING_DEFAULTS } from '@ab/settings';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { MyPapersScreen } from '@/account/staff';
import { identityPaper, IDENTITY, myPapers } from '@/account/staff/testing/papers.fixture';
import { createTestQueryClient, renderWithQuery } from '@/test/query';

const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canDismiss: jest.fn(() => false), replace: jest.fn() },
}));

const M = t.hr.phone.papers;
const SETTINGS = '/settings/public';
const switches = (on: boolean) => ({
  ...PUBLIC_SETTING_DEFAULTS,
  ...{ custom: {}, hr_enabled: on, hr_staff_file_enabled: on },
});
const askedPapers = () => mockApi.requests().filter(({ path }) => path !== SETTINGS);

/** Opened from a notice on a phone that has kept nothing yet. */
async function openCold(settings: unknown) {
  mockApi.answer('GET', SETTINGS, settings);
  mockApi.answer('GET', '/hr/me/papers', myPapers([identityPaper()]));
  await renderWithQuery(<MyPapersScreen home="/more/account" />, createTestQueryClient());
}

beforeEach(() => mockApi.reset());

test('until the settings answer it waits, and does not say it is off', async () => {
  let answer: (settings: object) => void = () => undefined;
  await openCold(new Promise<object>((resolve) => (answer = resolve)));
  expect(screen.getByLabelText(t.common.loading)).toBeTruthy();
  expect(screen.queryByText(M.off)).toBeNull();
  expect(askedPapers()).toHaveLength(0);
  await act(async () => answer(switches(true)));
  expect(await screen.findByText(IDENTITY.name_ar)).toBeTruthy();
});

test('answered with the part off, it says so and asks nothing', async () => {
  await openCold(switches(false));
  expect(await screen.findByText(M.off)).toBeTruthy();
  expect(askedPapers()).toHaveLength(0);
});

test('settings that cannot be read offer another try, which reads them again', async () => {
  await openCold(Promise.reject(new TypeError('Network request failed')));
  expect(await screen.findByText(t.common.loadFailed)).toBeTruthy();
  mockApi.answer('GET', SETTINGS, switches(true));
  await fireEvent.press(screen.getByRole('button', { name: t.mobile.retry }));
  expect(await screen.findByText(IDENTITY.name_ar)).toBeTruthy();
});
