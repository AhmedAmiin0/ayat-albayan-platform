import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { ContactScreen } from '@/inbox/leads/crm/contacts';
import {
  answerContacts,
  contactsClient,
  contactsRequests,
  detailOf,
  ID,
  ME,
  PHONE,
  SERVER_NOW,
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

const P = t.crm.contacts.phone.contact;
const LEAD = 'd1000000-0000-4000-8000-000000000001';
const STUDENT = 's1000000-0000-4000-8000-000000000001';
const chat = {
  conversation_id: ID(7),
  channel: 'whatsapp' as const,
  phone: PHONE,
  status: null,
  assignee: null,
};

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
});

test('switch off: nothing of the contact is read', async () => {
  answerContacts(mockApi);
  await renderWithQuery(<ContactScreen />, contactsClient({ on: false }));
  expect(await screen.findByText(t.crm.contacts.phone.off)).toBeTruthy();
  expect(contactsRequests(mockApi)).toEqual([]);
});

test('the name says where it comes from; today’s lead and student screens open', async () => {
  const links = { lead_id: LEAD, guardian_id: null, teacher_id: null };
  answerContacts(mockApi, {
    detail: detailOf({ name_source: 'lead', links, student_ids: [STUDENT] }),
  });
  await renderWithQuery(<ContactScreen />, contactsClient());
  expect(await screen.findByTestId('contact-source')).toHaveTextContent(
    t.crm.contacts.common.nameSource.lead,
  );
  await fireEvent.press(screen.getByRole('button', { name: P.openLead }));
  expect(router.push).toHaveBeenCalledWith(`/inbox/${LEAD}`, { withAnchor: true });
  await fireEvent.press(screen.getByRole('button', { name: P.openStudent.replace('{n}', '1') }));
  expect(router.push).toHaveBeenCalledWith(`/students/${STUDENT}`, { withAnchor: true });
});

test('notes are hidden while the API returns null (inbox off)', async () => {
  answerContacts(mockApi, { detail: detailOf({ notes: null }) });
  await renderWithQuery(<ContactScreen />, contactsClient());
  await screen.findByTestId('contact-source');
  expect(screen.queryByTestId('contact-notes')).toBeNull();
});

test('notes show when the API returns them', async () => {
  const note = {
    id: ID(8),
    body: 'تفضّل معلمة',
    author: { id: ME, name: 'زهراء' },
    created_at: SERVER_NOW,
  };
  answerContacts(mockApi, { detail: detailOf({ notes: [note] }) });
  await renderWithQuery(<ContactScreen />, contactsClient({ inbox: true }));
  expect(await screen.findByTestId('contact-notes')).toBeTruthy();
  expect(screen.getByText('تفضّل معلمة')).toBeTruthy();
});

test('a chat opens today’s thread; with the inbox on its status shows', async () => {
  answerContacts(mockApi, { detail: detailOf({ chats: [{ ...chat, status: 'open' }] }) });
  await renderWithQuery(<ContactScreen />, contactsClient({ inbox: true }));
  expect(await screen.findByText(new RegExp(t.crm.inbox.status.open))).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: P.openChat }));
  expect(router.push).toHaveBeenCalledWith('/inbox/thread/%2B966500000101');
});

test('without contacts.edit: no edit button, the parts read only', async () => {
  answerContacts(mockApi, { detail: detailOf() });
  await renderWithQuery(
    <ContactScreen />,
    contactsClient({ role: 'sales', keys: ['contacts.read'] }),
  );
  await screen.findByTestId('contact-source');
  expect(screen.queryByRole('button', { name: t.common.edit })).toBeNull();
  expect(screen.queryByRole('button', { name: t.crm.contacts.phone.tags.add })).toBeNull();
});
