import { screen } from '@testing-library/react-native';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/mobile-kit';
import { staffMe } from '@/account/staff/testing/papers.fixture';
import { profileFixture } from '@/test/account';
import { createTestQueryClient, renderWithQuery, seedPublicConfig } from '@/test/query';
import { AccountScreen } from '@/account/screens/AccountScreen/AccountScreen';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canDismiss: jest.fn(() => false), replace: jest.fn() },
}));

beforeEach(() => {
  mockApi.reset();
  mockApi.answer('GET', '/me/profile', profileFixture);
  mockApi.answer('GET', '/hr/me', staffMe({ state: 'complete' }));
});

test('«my work» stands above the forms once the staff file is on', async () => {
  const client = createTestQueryClient();
  seedPublicConfig(client, { hr_enabled: true, hr_staff_file_enabled: true });
  await renderWithQuery(<AccountScreen home="/more" />, client);
  expect(await screen.findByText(t.hr.papers.chip.complete)).toBeTruthy();
  const titles = screen.getAllByRole('header').map((h) => String(h.props.children));
  expect(titles.indexOf(t.hr.phone.papers.section)).toBeLessThan(
    titles.indexOf(t.account.avatar.title),
  );
});

test('off, as in every academy at first: the account page is as it was', async () => {
  await renderWithQuery(<AccountScreen home="/more" />);
  expect(await screen.findByRole('header', { name: t.account.name.title })).toBeTruthy();
  expect(screen.queryByText(t.hr.phone.papers.title)).toBeNull();
  expect(mockApi.reads().map(({ path }) => path)).not.toContain('/hr/me');
});
