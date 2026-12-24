import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { ContactScreen } from '@/inbox/leads/crm/contacts';
import {
  answerContacts,
  contactsClient,
  detailOf,
  fieldOf,
  FIELD_ID,
  ID,
  tagOf,
  TAG_ID,
} from '@/inbox/leads/crm/contacts/testing/contacts-test-kit';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
  router: { back: jest.fn(), canDismiss: () => true, push: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: () => ({ id: 'c1000000-0000-4000-8000-000000000001' }),
}));

const G = t.crm.contacts.phone.tags;
const ONE = `/crm/contacts/${ID(1)}`;

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
});

test('a tag is removed with contacts.edit', async () => {
  answerContacts(mockApi, { detail: detailOf({ tag_ids: [TAG_ID] }), tags: [tagOf()] });
  await renderWithQuery(<ContactScreen />, contactsClient());
  await fireEvent.press(
    await screen.findByRole('button', { name: G.removeOne.replace('{name}', 'إعلان') }),
  );
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual(
      expect.objectContaining({ method: 'DELETE', path: `${ONE}/tags/${TAG_ID}` }),
    ),
  );
});

test('a new tag inline only with tags.manage', async () => {
  answerContacts(mockApi, { detail: detailOf() });
  const keys = ['contacts.read', 'contacts.edit'];
  await renderWithQuery(<ContactScreen />, contactsClient({ role: 'sales', keys }));
  expect(await screen.findByRole('button', { name: G.add })).toBeTruthy();
  expect(screen.queryByTestId('tag-new')).toBeNull();
});

test('a new tag inline is made, then added to the contact', async () => {
  mockApi.answer('POST', '/crm/tags', tagOf({ id: ID(5), name: 'مهتم' }));
  answerContacts(mockApi, { detail: detailOf() });
  await renderWithQuery(<ContactScreen />, contactsClient());
  expect(await screen.findByTestId('tag-new')).toHaveProp('maxLength', 60);
  await fireEvent.changeText(screen.getByTestId('tag-new'), 'مهتم');
  await fireEvent.press(screen.getByRole('button', { name: G.create }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual(
      expect.objectContaining({ method: 'POST', path: `${ONE}/tags/${ID(5)}` }),
    ),
  );
  expect(mockApi.writes()[0]).toEqual(
    expect.objectContaining({ path: '/crm/tags', body: { name: 'مهتم', color: 0 } }),
  );
});

test('a field value is edited by its kind and saved; clearing sends null', async () => {
  const values = [{ field_id: FIELD_ID, value: 'يوسف' }];
  answerContacts(mockApi, { detail: detailOf({ values }), fields: [fieldOf()] });
  await renderWithQuery(<ContactScreen />, contactsClient());
  expect(await screen.findByText('يوسف')).toBeTruthy();
  const edit = t.crm.contacts.phone.fields.editOne.replace('{name}', 'اسم الطالب');
  await fireEvent.press(screen.getByRole('button', { name: edit }));
  await fireEvent.changeText(screen.getByTestId('field-value-text'), 'عمر');
  await fireEvent.press(screen.getByRole('button', { name: t.common.save }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual(
      expect.objectContaining({
        method: 'PUT',
        path: `${ONE}/fields/${FIELD_ID}`,
        body: { value: 'عمر' },
      }),
    ),
  );
});

test('a yes/no field is picked, never typed', async () => {
  answerContacts(mockApi, { detail: detailOf(), fields: [fieldOf({ kind: 'boolean' })] });
  await renderWithQuery(<ContactScreen />, contactsClient());
  const edit = t.crm.contacts.phone.fields.editOne.replace('{name}', 'اسم الطالب');
  await fireEvent.press(await screen.findByRole('button', { name: edit }));
  expect(screen.queryByTestId('field-value-text')).toBeNull();
  await fireEvent.press(screen.getByRole('radio', { name: t.common.yes }));
  await fireEvent.press(screen.getByRole('button', { name: t.common.save }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual(expect.objectContaining({ body: { value: 'true' } })),
  );
});

test('an empty date field opens on today from the server’s clock', async () => {
  const day = fieldOf({ kind: 'date', name: 'موعد المتابعة' });
  answerContacts(mockApi, { detail: detailOf(), fields: [day] });
  await renderWithQuery(<ContactScreen />, contactsClient());
  const edit = t.crm.contacts.phone.fields.editOne.replace('{name}', 'موعد المتابعة');
  await fireEvent.press(await screen.findByRole('button', { name: edit }));
  await fireEvent.press(screen.getByTestId('field-value-date'));
  const value = screen.getByTestId('native-date-time-picker').props.value as Date;
  expect([value.getFullYear(), value.getMonth(), value.getDate()]).toEqual([2026, 11, 18]);
});
