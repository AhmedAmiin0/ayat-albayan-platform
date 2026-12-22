import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { aConversationRow } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { router } from 'expo-router';
import { renderWithQuery } from '@/test/query';
import { CrmInboxList } from '@/inbox/leads/crm/CrmInboxList';
import { crmScope } from '@/inbox/leads/crm/crm-scope';
import {
  answerCrm,
  crmClient,
  crmRequests,
  pageOf,
} from '@/inbox/leads/crm/testing/crm-test-kit';
import { listPaths, queryOf } from './list-setup';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
  router: { back: jest.fn(), canGoBack: () => true, push: jest.fn() },
  useLocalSearchParams: () => ({}),
}));

const S = t.crm.inbox.screen;
const lastQuery = () => queryOf(listPaths(crmRequests(mockApi).map((r) => r.path)).at(-1) ?? '');

beforeEach(() => {
  mockApi.reset();
  crmScope.getState().clear();
  answerCrm(mockApi);
});

test('«معاينة كـ» المبيعات: the list asked `as` sales with a read-only banner; back to own', async () => {
  await renderWithQuery(<CrmInboxList />, crmClient({ role: 'admin' }));
  await fireEvent.press(await screen.findByTestId('crm-filter-button'));
  await fireEvent.press(screen.getByRole('radio', { name: S.roles.sales }));
  const banner = S.previewBanner.replace('{role}', S.roles.sales);
  expect(await screen.findByText(banner)).toBeTruthy();
  await waitFor(() => expect(lastQuery()).toMatchObject({ as: 'sales', tab: 'mine' }));
  expect(screen.queryByTestId('team-now')).toBeNull();
  await fireEvent.press(screen.getByTestId('crm-filter-button'));
  await fireEvent.press(screen.getByRole('radio', { name: S.roles.admin }));
  await waitFor(() => expect(screen.queryByText(banner)).toBeNull());
  expect(crmScope.getState().preview).toBeUndefined();
});

test('as a teacher: «محادثات طلابي» asked with as=teacher; no write while previewing', async () => {
  await renderWithQuery(<CrmInboxList />, crmClient({ role: 'admin' }));
  await fireEvent.press(await screen.findByTestId('crm-filter-button'));
  await fireEvent.press(screen.getByRole('radio', { name: S.roles.teacher }));
  await waitFor(() => expect(lastQuery()).toMatchObject({ as: 'teacher', tab: 'students' }));
  expect(mockApi.writes()).toEqual([]);
});

test('sales hold no inbox.preview_as: no preview choice in their filter sheet', async () => {
  await renderWithQuery(<CrmInboxList />, crmClient({ role: 'sales' }));
  await fireEvent.press(await screen.findByTestId('crm-filter-button'));
  expect(screen.queryByRole('radio', { name: S.roles.teacher })).toBeNull();
  expect(screen.getByTestId('crm-available')).toBeTruthy();
});

test('«متاحة لاستلام محادثات جديدة»: PUT availability with the new value', async () => {
  await renderWithQuery(<CrmInboxList />, crmClient({ role: 'sales' }));
  await fireEvent.press(await screen.findByTestId('crm-filter-button'));
  await fireEvent(screen.getByRole('switch'), 'valueChange', false);
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual(
      expect.objectContaining({
        method: 'PUT',
        path: '/crm/inbox/availability',
        body: { available: false },
      }),
    ),
  );
});

test('a row tapped while previewing opens nothing: opening a chat reads it on the server', async () => {
  answerCrm(mockApi, { page: pageOf([aConversationRow().build()]) });
  await renderWithQuery(<CrmInboxList />, crmClient({ role: 'admin' }));
  await fireEvent.press(await screen.findByTestId('crm-filter-button'));
  await fireEvent.press(screen.getByRole('radio', { name: S.roles.sales }));
  await fireEvent.press(await screen.findByTestId('chat-row'));
  expect(router.push).not.toHaveBeenCalled();
  expect(crmScope.getState().opened).toEqual({});
});
