import { ApiError } from '@ab/client-core';
import { mockCall } from '@ab/testing/mock-call';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { t } from '@ab/mobile-kit';
import { StaffSection } from '@/account/staff';
import { staffMe } from '@/account/staff/testing/papers.fixture';
import { createTestQueryClient, renderWithQuery, seedPublicConfig } from '@/test/query';

const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const ON = { hr_enabled: true, hr_staff_file_enabled: true };
const M = t.hr.phone.papers;
const settle = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)));

async function setup(switches: Partial<typeof ON> = {}) {
  const client = createTestQueryClient();
  seedPublicConfig(client, { ...ON, ...switches });
  await renderWithQuery(<StaffSection home="/teacher/more" />, client);
  await settle();
}

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
});

test('one row with the state of the papers in words, opening them in this tree', async () => {
  mockApi.answer('GET', '/hr/me', staffMe({ state: 'missing', count: 2 }));
  await setup();
  expect(screen.getByRole('header', { name: M.section })).toBeTruthy();
  expect(screen.getByText('تنقص ورقتان')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: /أوراقي/ }));
  expect(router.push).toHaveBeenCalledWith('/teacher/more/account/papers');
});

test.each([{ hr_enabled: false }, { hr_staff_file_enabled: false }])(
  'switched off (%j): no row, and nothing is asked',
  async (switches) => {
    await setup(switches);
    expect(screen.toJSON()).toBeNull();
    expect(mockApi.requests()).toHaveLength(0);
  },
);

test.each([
  ['somebody without a staff row', new ApiError(404, { code: 'not_found' })],
  ['the part went off meanwhile', new ApiError(404, { code: 'hr_part_off' })],
  ['the server is down', new ApiError(500)],
])('%s: no row, and the account page says nothing of it', async (_why, error) => {
  mockApi.onRead(() => Promise.reject(error));
  await setup();
  expect(screen.toJSON()).toBeNull();
});
