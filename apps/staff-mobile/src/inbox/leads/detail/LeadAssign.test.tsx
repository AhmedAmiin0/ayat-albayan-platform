import { leadRow } from '@ab/shared/testing';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { huda } from '@/inbox/shared/fixtures';
import { LeadAssign } from './LeadAssign';
import { free, leadsBackend, owned } from '@/inbox/leads/list/leads-fixtures';
import { leadKeys } from '@/core/lib/keys';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const OMAR = '5a1a0000-0000-4000-8000-000000000002';
const mockApiFetch = jest.fn();
const mockApiSend = jest.fn();
const mockApi = mockCall();
mockApi.onRead(byPath((mockPath: string) => mockApiFetch(mockPath)));
mockApi.onWrite(bySend((...mockArgs: unknown[]) => mockApiSend(...mockArgs)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

beforeEach(() => {
  mockApiFetch.mockReset().mockImplementation(leadsBackend(['leads.assign']));
  mockApiSend.mockReset();
});

test('the current owner is the chosen pill; the people come from GET /sales/people', async () => {
  await renderWithQuery(<LeadAssign lead={owned} />, createTestQueryClient({ meFromApi: true }));
  expect(await screen.findByRole('radio', { name: 'عمر' })).toBeTruthy();
  expect(screen.getByRole('radio', { name: 'سارة', checked: true })).toBeTruthy();
  expect(screen.getByRole('radio', { name: t.sales.assign.none })).toBeTruthy();
});

test('picking a person POSTs profileId, patches the detail and refetches the lists', async () => {
  mockApiSend.mockResolvedValue(leadRow({ assigned_to: OMAR }));
  const client = createTestQueryClient({ meFromApi: true });
  client.setQueryData(['leads', free.id], free);
  const invalidate = jest.spyOn(client, 'invalidateQueries');
  await renderWithQuery(<LeadAssign lead={free} />, client);
  await fireEvent.press(await screen.findByRole('radio', { name: 'عمر' }));
  expect(mockApiSend).toHaveBeenCalledWith('POST', `/leads/${free.id}/assign`, { profileId: OMAR });
  await waitFor(() =>
    expect(client.getQueryData(['leads', free.id])).toMatchObject({
      assigned_to: OMAR,
      assigned_to_name: 'عمر',
    }),
  );
  expect(await screen.findByText(t.mobileLeads.assignRowSaved)).toBeTruthy();
  expect(invalidate).toHaveBeenCalledWith({ queryKey: leadKeys.lists });
});

test('«بدون مسؤول» takes the lead back with profileId null', async () => {
  mockApiSend.mockResolvedValue(leadRow());
  await renderWithQuery(<LeadAssign lead={owned} />, createTestQueryClient({ meFromApi: true }));
  await screen.findByRole('radio', { name: 'عمر' });
  await fireEvent.press(screen.getByRole('radio', { name: t.sales.assign.none }));
  expect(mockApiSend).toHaveBeenCalledWith('POST', `/leads/${owned.id}/assign`, {
    profileId: null,
  });
});

test('a refused assignment shows the error', async () => {
  mockApiSend.mockRejectedValue(new ApiError(400, { code: 'not_a_salesperson' }));
  await renderWithQuery(<LeadAssign lead={free} />, createTestQueryClient({ meFromApi: true }));
  await fireEvent.press(await screen.findByRole('radio', { name: 'سارة' }));
  expect(await screen.findByText(t.common.error)).toBeTruthy();
});

test('an owner the list no longer has still shows by the name the API sent', async () => {
  await renderWithQuery(
    <LeadAssign lead={{ ...huda, assigned_to: 'gone', assigned_to_name: 'منى' }} />,
    createTestQueryClient({ meFromApi: true }),
  );
  expect(await screen.findByRole('radio', { name: 'منى', checked: true })).toBeTruthy();
});

test('the people list failing offers a retry; no leads.assign renders nothing', async () => {
  mockApiFetch.mockImplementation((path: string) =>
    path === '/auth/me'
      ? Promise.resolve({ permissions: ['leads.assign'] })
      : Promise.reject(new Error('offline')),
  );
  const first = await renderWithQuery(
    <LeadAssign lead={free} />,
    createTestQueryClient({ meFromApi: true }),
  );
  expect(await screen.findByText(t.mobileLeads.peopleFailed)).toBeTruthy();
  expect(screen.getByRole('button', { name: t.mobile.retry })).toBeTruthy();
  await first.unmount();
  mockApiFetch.mockImplementation(leadsBackend(['leads.read']));
  await renderWithQuery(<LeadAssign lead={free} />, createTestQueryClient({ meFromApi: true }));
  await waitFor(() => expect(screen.queryByText(t.mobileLeads.assignTitle)).toBeNull());
});
