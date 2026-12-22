import { screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { ContactPanel } from '@/inbox/leads/crm/contacts/ContactPanel';
import {
  answerContacts,
  contactsClient,
  contactsRequests,
  detailOf,
  fieldOf,
  pageOf,
  PHONE,
  rowOf,
  tagOf,
  TAG_ID,
} from '@/inbox/leads/crm/contacts/testing/contacts-test-kit';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const G = t.crm.contacts.phone.tags;

beforeEach(() => {
  mockApi.reset();
  answerContacts(mockApi, {
    page: pageOf([rowOf({ phones: ['+966500000999'] }), rowOf({ tag_ids: [TAG_ID] })]),
    detail: detailOf({ tag_ids: [TAG_ID] }),
    tags: [tagOf()],
    fields: [fieldOf()],
  });
});

test('contacts off: nothing, and no read', async () => {
  await renderWithQuery(<ContactPanel thread={PHONE} open />, contactsClient({ on: false }));
  expect(screen.queryByTestId('crm-contact-crm')).toBeNull();
  expect(contactsRequests(mockApi)).toEqual([]);
});

test('without contacts.read: nothing, and no read', async () => {
  await renderWithQuery(
    <ContactPanel thread={PHONE} open />,
    contactsClient({ role: 'sales', keys: [] }),
  );
  expect(screen.queryByTestId('crm-contact-crm')).toBeNull();
  expect(contactsRequests(mockApi)).toEqual([]);
});

test('a closed sheet reads nothing', async () => {
  await renderWithQuery(<ContactPanel thread={PHONE} open={false} />, contactsClient());
  expect(contactsRequests(mockApi)).toEqual([]);
});

test('contacts.read only: tags and fields shown, read only', async () => {
  const client = contactsClient({ role: 'sales', keys: ['contacts.read'] });
  await renderWithQuery(<ContactPanel thread={PHONE} open />, client);
  expect(await screen.findByTestId('crm-contact-crm')).toBeTruthy();
  expect((await screen.findAllByText('إعلان')).length).toBeGreaterThan(0);
  expect(await screen.findByText('اسم الطالب')).toBeTruthy();
  expect(screen.queryByRole('button', { name: G.add })).toBeNull();
  expect(screen.queryByRole('button', { name: G.removeOne.replace('{name}', 'إعلان') })).toBeNull();
  expect(screen.queryByRole('button', { name: new RegExp(t.common.edit) })).toBeNull();
});

test('with contacts.edit: editable', async () => {
  await renderWithQuery(<ContactPanel thread={PHONE} open />, contactsClient());
  expect(
    await screen.findByRole('button', { name: G.removeOne.replace('{name}', 'إعلان') }),
  ).toBeTruthy();
  expect(screen.getByRole('button', { name: G.add })).toBeTruthy();
});
