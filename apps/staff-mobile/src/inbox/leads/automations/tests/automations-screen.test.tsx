import { systemPermissionsOf } from '@ab/catalog';

import { anAutomation } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen } from '@testing-library/react-native';
import { pathKey, t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery, seedPublicConfig } from '@/test/query';
import { AutomationsScreen } from '@/inbox/leads/automations';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
  router: { back: jest.fn(), canDismiss: () => true, push: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: jest.fn(() => ({})),
}));

const w = t.crm.automations;

function client(on: boolean, role: 'admin' | 'teacher' = 'admin') {
  const c = createTestQueryClient();
  seedPublicConfig(c, { crm_automations_enabled: on });
  c.setQueryData(pathKey('/auth/me'), {
    id: 'e1000000-0000-4000-8000-000000000001',
    role,
    permissions: systemPermissionsOf(role),
  });
  return c;
}

const row = () => {
  const {
    draft: _d,
    problems: _p,
    live_published_at: _l,
    server_now: _s,
    ...r
  } = anAutomation().published().build();
  return r;
};

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
});

test('with the section off: nothing asked', async () => {
  await renderWithQuery(<AutomationsScreen />, client(false));
  expect(mockApi.requests()).toEqual([]);
});

test('a teacher is never asked about automations', async () => {
  await renderWithQuery(<AutomationsScreen />, client(true, 'teacher'));
  expect(mockApi.requests()).toEqual([]);
});

test('lists each automation and asks before switching one on', async () => {
  mockApi.answer('GET', '/crm/automations', {
    items: [row()],
    server_now: '2027-01-04T09:00:00.000Z',
  });
  await renderWithQuery(<AutomationsScreen />, client(true));
  expect(await screen.findByText(anAutomation().build().name)).toBeTruthy();
  void fireEvent(screen.getByRole('switch'), 'valueChange', true);
  expect(await screen.findByText(w.confirmOn)).toBeTruthy();
  expect(mockApi.requests().filter((r) => r.method === 'POST')).toEqual([]);
});
