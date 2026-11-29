import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { LeadsList } from '@/inbox/leads/list/LeadsList/LeadsList';
import { leadsBackend } from '@/inbox/leads/list/leads-fixtures';

const mockApiFetch = jest.fn();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  apiFetch: (mockPath: string) => mockApiFetch(mockPath),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const backend = leadsBackend(['leads.assign'], []);
const failingLeads = (path: string) =>
  path.startsWith('/leads') ? Promise.reject(new Error('offline')) : backend(path);

beforeEach(() => mockApiFetch.mockReset());

test('a failed first load offers a retry and no empty note', async () => {
  mockApiFetch.mockImplementation(failingLeads);
  await renderWithQuery(<LeadsList switcher={null} />, createTestQueryClient({ meFromApi: true }));
  expect(await screen.findByRole('button', { name: t.mobile.retry })).toBeTruthy();
  expect(screen.queryByRole('header', { name: t.leads.empty })).toBeNull();
});

test('the retry loads the list again and shows its empty note', async () => {
  mockApiFetch.mockImplementation(failingLeads);
  await renderWithQuery(<LeadsList switcher={null} />, createTestQueryClient({ meFromApi: true }));
  mockApiFetch.mockImplementation(backend);
  await fireEvent.press(await screen.findByRole('button', { name: t.mobile.retry }));
  expect(await screen.findByRole('header', { name: t.leads.empty })).toBeTruthy();
});

test('while the first page loads it shows neither the error nor the empty note', async () => {
  mockApiFetch.mockImplementation((path: string) =>
    path.startsWith('/leads') ? new Promise(() => undefined) : backend(path),
  );
  await renderWithQuery(<LeadsList switcher={null} />, createTestQueryClient({ meFromApi: true }));
  expect(screen.queryByRole('button', { name: t.mobile.retry })).toBeNull();
  expect(screen.queryByRole('header', { name: t.leads.empty })).toBeNull();
});
