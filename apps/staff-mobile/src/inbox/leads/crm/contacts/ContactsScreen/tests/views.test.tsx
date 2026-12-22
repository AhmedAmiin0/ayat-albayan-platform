import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { ContactsScreen } from '@/inbox/leads/crm/contacts';
import {
  answerContacts,
  contactsClient,
  tagOf,
  TAG_ID,
  viewOf,
} from '@/inbox/leads/crm/contacts/testing/contacts-test-kit';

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

const V = t.crm.contacts.phone.views;
const F = t.crm.contacts.phone.filters;
const VIEW = viewOf();

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  mockApi.reset();
  answerContacts(mockApi, { views: [VIEW], tags: [tagOf()] });
});

test('the sheet’s filters reach the list; then the current view is saved with them', async () => {
  await renderWithQuery(<ContactsScreen />, contactsClient());
  await fireEvent.press(
    await screen.findByRole('button', { name: t.crm.contacts.phone.list.filter }),
  );
  await fireEvent.press(await screen.findByRole('radio', { name: 'إعلان' }));
  await fireEvent.press(screen.getByRole('button', { name: F.apply }));
  await waitFor(() =>
    expect(mockApi.reads().some((r) => r.path.includes(`tag=${TAG_ID}`))).toBe(true),
  );
  expect(
    screen.getByRole('button', { name: `${t.crm.contacts.phone.list.filter} · 1` }),
  ).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.crm.contacts.phone.list.saveView }));
  await fireEvent.changeText(await screen.findByTestId('view-name'), 'وسم الإعلان');
  await fireEvent.press(screen.getByRole('button', { name: V.save }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual(
      expect.objectContaining({
        method: 'POST',
        path: '/crm/contact-views',
        body: { name: 'وسم الإعلان', filters: { view: 'all', tag: TAG_ID } },
      }),
    ),
  );
});

test('one’s own view is renamed and deleted', async () => {
  await renderWithQuery(<ContactsScreen />, contactsClient());
  await fireEvent.press(
    await screen.findByRole('button', { name: t.crm.contacts.phone.list.saveView }),
  );
  await fireEvent.press(
    await screen.findByRole('button', { name: V.renameOne.replace('{name}', 'متابعة') }),
  );
  await fireEvent.changeText(screen.getByTestId('view-name'), 'متابعة يومية');
  await fireEvent.press(screen.getByRole('button', { name: V.rename }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual(
      expect.objectContaining({
        method: 'PATCH',
        path: `/crm/contact-views/${VIEW.id}`,
        body: { name: 'متابعة يومية' },
      }),
    ),
  );
  await fireEvent.press(
    screen.getByRole('button', { name: V.deleteOne.replace('{name}', 'متابعة') }),
  );
  expect(mockApi.writes().some((w) => w.method === 'DELETE')).toBe(false);
  const [title, body, buttons] = jest.mocked(Alert.alert).mock.calls[0] ?? [];
  expect(title).toBe(V.deleteTitle);
  expect(body).toBe(V.deleteBody.replace('{name}', 'متابعة'));
  await act(async () => buttons?.find((b) => b.style === 'destructive')?.onPress?.());
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual(
      expect.objectContaining({ method: 'DELETE', path: `/crm/contact-views/${VIEW.id}` }),
    ),
  );
});

test('deleting a view returns the list to «الكل»', async () => {
  await renderWithQuery(<ContactsScreen />, contactsClient());
  await fireEvent.press(await screen.findByRole('tab', { name: 'متابعة' }));
  await fireEvent.press(screen.getByRole('button', { name: t.crm.contacts.phone.list.saveView }));
  await fireEvent.press(
    await screen.findByRole('button', { name: V.deleteOne.replace('{name}', 'متابعة') }),
  );
  const buttons = jest.mocked(Alert.alert).mock.calls[0]?.[2];
  await act(async () => buttons?.find((b) => b.style === 'destructive')?.onPress?.());
  await waitFor(() =>
    expect(
      screen.getByRole('tab', { name: new RegExp(t.crm.contacts.common.views.all) }),
    ).toBeSelected(),
  );
});

test('a name already taken is said in words', async () => {
  mockApi.onWrite(async () => {
    const { ApiError } = jest.requireActual('@ab/client-core');
    throw new ApiError(409, { code: 'view_name_taken' });
  });
  await renderWithQuery(<ContactsScreen />, contactsClient());
  await fireEvent.press(
    await screen.findByRole('button', { name: t.crm.contacts.phone.list.saveView }),
  );
  await fireEvent.changeText(await screen.findByTestId('view-name'), 'متابعة');
  await fireEvent.press(screen.getByRole('button', { name: V.save }));
  expect(await screen.findByText(t.crm.contacts.common.errors.view_name_taken)).toBeTruthy();
});
