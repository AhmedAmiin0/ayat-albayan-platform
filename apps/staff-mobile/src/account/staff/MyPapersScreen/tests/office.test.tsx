import { ApiError } from '@ab/client-core';
import { mockCall } from '@ab/testing/mock-call';
import { screen } from '@testing-library/react-native';
import { pathKey, t } from '@ab/mobile-kit';
import { MyPapersScreen } from '@/account/staff';
import { identityPaper, myPapers } from '@/account/staff/testing/papers.fixture';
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

// The office gets the same notice as the person, and only the website lets it accept a paper.
async function show(permissions: string[], hr_staff_file_enabled = true) {
  const client = createTestQueryClient();
  seedPublicConfig(client, { hr_enabled: true, hr_staff_file_enabled });
  client.setQueryData(pathKey('/auth/me'), { role: 'admin', permissions });
  await renderWithQuery(<MyPapersScreen home="/more/account" />, client);
}

beforeEach(() => mockApi.reset());

test('somebody who reviews papers is told where, under their own', async () => {
  mockApi.answer('GET', '/hr/me/papers', myPapers([identityPaper()]));
  await show(['staff.papers']);
  expect(await screen.findByText(t.hr.papers.states.valid)).toBeTruthy();
  expect(screen.getByText(M.officeHint)).toBeTruthy();
});

test('and also with no papers of their own', async () => {
  mockApi.onRead(() => Promise.reject(new ApiError(404, { code: 'not_found' })));
  await show(['staff.papers']);
  expect(await screen.findByText(M.none)).toBeTruthy();
  expect(screen.getByText(M.officeHint)).toBeTruthy();
});

test('nobody else is, and nothing speaks of papers while the part is off', async () => {
  mockApi.answer('GET', '/hr/me/papers', myPapers([identityPaper()]));
  await show([]);
  await screen.findByText(t.hr.papers.states.valid);
  expect(screen.queryByText(M.officeHint)).toBeNull();
});

test('switched off: only that the page is off', async () => {
  await show(['staff.papers'], false);
  expect(screen.getByText(M.off)).toBeTruthy();
  expect(screen.queryByText(M.officeHint)).toBeNull();
});
