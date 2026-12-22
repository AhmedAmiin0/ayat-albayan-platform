import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { ContactForm } from '@/inbox/leads/crm/contacts';
import {
  answerContacts,
  contactsClient,
  detailOf,
  ID,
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

const F = t.crm.contacts.phone.form;

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  jest.mocked(useLocalSearchParams).mockReturnValue({});
  answerContacts(mockApi);
});

test('without contacts.edit: no form', async () => {
  await renderWithQuery(
    <ContactForm />,
    contactsClient({ role: 'sales', keys: ['contacts.read'] }),
  );
  expect(await screen.findByText(t.crm.contacts.phone.off)).toBeTruthy();
  expect(screen.queryByTestId('contact-phone')).toBeNull();
});

test('a new contact: nothing sent without a number or handle, then created and opened', async () => {
  mockApi.answer('POST', '/crm/contacts', detailOf({ id: ID(3) }));
  await renderWithQuery(<ContactForm />, contactsClient());
  await fireEvent.press(await screen.findByRole('button', { name: t.common.save }));
  expect(screen.getByText(F.needOne)).toBeTruthy();
  expect(mockApi.writes()).toEqual([]);
  await fireEvent.changeText(screen.getByTestId('contact-phone'), '+966500000101');
  await fireEvent.press(screen.getByRole('button', { name: t.common.save }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual(
      expect.objectContaining({
        path: '/crm/contacts',
        body: { phone: '+966500000101', handles: [] },
      }),
    ),
  );
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith(`/more/contacts/${ID(3)}`));
});

test('an edit: an official name is not offered; a handle is added and one removed', async () => {
  jest.mocked(useLocalSearchParams).mockReturnValue({ id: ID(1) });
  const held = { channel: 'instagram' as const, handle: 'old.one' };
  answerContacts(mockApi, { detail: detailOf({ name_source: 'guardian', handles: [held] }) });
  await renderWithQuery(<ContactForm />, contactsClient());
  expect(await screen.findByText(t.crm.contacts.common.nameSource.guardian)).toBeTruthy();
  expect(screen.queryByTestId('contact-name')).toBeNull();
  expect(screen.queryByTestId('contact-phone')).toBeNull();
  await fireEvent.changeText(screen.getByTestId('contact-messenger'), 'New.Page');
  await fireEvent.press(screen.getByRole('checkbox'));
  await fireEvent.press(screen.getByRole('button', { name: t.common.save }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual(
      expect.objectContaining({
        method: 'PATCH',
        path: `/crm/contacts/${ID(1)}`,
        body: {
          add_handles: [{ channel: 'messenger', handle: 'new.page' }],
          remove_handles: [held],
        },
      }),
    ),
  );
});

test('an edit with a handle that does not parse says so and sends nothing', async () => {
  jest.mocked(useLocalSearchParams).mockReturnValue({ id: ID(1) });
  answerContacts(mockApi, { detail: detailOf() });
  await renderWithQuery(<ContactForm />, contactsClient());
  await fireEvent.changeText(await screen.findByTestId('contact-instagram'), 'two words');
  await fireEvent.press(screen.getByRole('button', { name: t.common.save }));
  expect(await screen.findByText(F.badHandle)).toBeTruthy();
  expect(mockApi.writes()).toEqual([]);
});

test('a saved edit goes back to the contact below it, never a second copy', async () => {
  jest.mocked(useLocalSearchParams).mockReturnValue({ id: ID(1) });
  answerContacts(mockApi, { detail: detailOf() });
  mockApi.answer('PATCH', `/crm/contacts/${ID(1)}`, detailOf());
  await renderWithQuery(<ContactForm />, contactsClient());
  await fireEvent.changeText(await screen.findByTestId('contact-name'), 'اسم جديد');
  await fireEvent.press(screen.getByRole('button', { name: t.common.save }));
  await waitFor(() => expect(router.back).toHaveBeenCalled());
  await fireEvent.press(screen.getByRole('button', { name: t.common.back }));
  expect(router.back).toHaveBeenCalledTimes(2);
  expect(router.replace).not.toHaveBeenCalled();
});
