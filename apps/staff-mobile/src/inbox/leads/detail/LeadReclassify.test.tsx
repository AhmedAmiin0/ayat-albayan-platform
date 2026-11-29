import { jobApplicant } from '@ab/shared/testing';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { LeadReclassify } from './LeadReclassify';
import { leadKeys } from '@/core/lib/keys';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockBack = jest.fn();
jest.mock('expo-router', () => ({ router: { back: () => mockBack() } }));

beforeEach(() => {
  mockApi.reset('write');
  mockBack.mockReset();
});

async function ask() {
  const client = createTestQueryClient();
  const invalidate = jest.spyOn(client, 'invalidateQueries');
  await renderWithQuery(<LeadReclassify id="a1" />, client);
  await fireEvent.press(screen.getByRole('button', { name: t.leads.reclassifyAsApplicant }));
  return { invalidate };
}

test('asks first, in today’s words', async () => {
  await ask();
  expect(screen.getByText(t.leads.reclassifyConfirm)).toBeTruthy();
  expect(screen.getByRole('button', { name: t.leads.keepHere })).toBeTruthy();
  expect(mockApi.writes()).toHaveLength(0);
});

test('«أبقِها هنا» closes the question without a request', async () => {
  await ask();
  await fireEvent.press(screen.getByRole('button', { name: t.leads.keepHere }));
  expect(screen.queryByText(t.leads.reclassifyConfirm)).toBeNull();
  expect(mockApi.writes()).toHaveLength(0);
});

test('confirm: POST reclassify, pop back, refetch every lead list', async () => {
  mockApi.onWrite(() => jobApplicant({ id: 'j1' }));
  const { invalidate } = await ask();
  await fireEvent.press(screen.getByRole('button', { name: t.leads.reclassifyAsApplicant }));
  expect(mockApi.writes()).toContainEqual({
    method: 'POST',
    path: '/leads/a1/reclassify',
    body: undefined,
  });
  await waitFor(() => expect(mockBack).toHaveBeenCalled());
  expect(invalidate).toHaveBeenCalledWith({ queryKey: leadKeys.all });
});

test('a failed move stays on the screen with the error', async () => {
  mockApi.onWrite(() => Promise.reject(new ApiError(500)));
  await ask();
  await fireEvent.press(screen.getByRole('button', { name: t.leads.reclassifyAsApplicant }));
  expect(await screen.findByText(t.common.error)).toBeTruthy();
  expect(mockBack).not.toHaveBeenCalled();
  expect(screen.getByText(t.leads.reclassifyConfirm)).toBeTruthy();
});
