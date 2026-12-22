import { fireEvent, screen, within } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery, seedPublicConfig } from '@/test/query';
import { CrmChatBar } from '@/inbox/leads/crm/CrmChatBar';
import { crmScope } from '@/inbox/leads/crm/crm-scope';
import { answerCrm, crmClient, openFromList } from '@/inbox/leads/crm/testing/crm-test-kit';
import {
  answerContacts,
  contactsRequests,
  detailOf,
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

const S = t.crm.inbox.screen;

beforeEach(() => {
  mockApi.reset();
  crmScope.getState().clear();
  answerContacts(mockApi, {
    page: pageOf([rowOf({ tag_ids: [TAG_ID] })]),
    detail: detailOf({ tag_ids: [TAG_ID] }),
    tags: [tagOf()],
  });
  answerCrm(mockApi);
});

async function openContact(contacts: boolean) {
  openFromList(PHONE);
  const client = crmClient({ role: 'admin' });
  seedPublicConfig(client, { crm_inbox_enabled: true, crm_contacts_enabled: contacts });
  await renderWithQuery(<CrmChatBar thread={PHONE} lessons={[]} />, client);
  await fireEvent.press(await screen.findByRole('button', { name: S.contactTitle }));
}

test('contacts off: exactly today’s sheet, not one contacts read', async () => {
  await openContact(false);
  expect(within(screen.getByTestId('crm-contact')).getByTestId('crm-identity')).toBeTruthy();
  expect(screen.queryByTestId('crm-contact-crm')).toBeNull();
  expect(contactsRequests(mockApi)).toEqual([]);
});

test('contacts on: the chat’s contact found by its number, its tags in the sheet', async () => {
  await openContact(true);
  expect(await screen.findByTestId('crm-contact-crm')).toBeTruthy();
  expect((await screen.findAllByText('إعلان')).length).toBeGreaterThan(0);
  const lookups = contactsRequests(mockApi).filter((r) => r.path.startsWith('/crm/contacts?'));
  expect(lookups[0]?.path).toContain(`q=${encodeURIComponent(PHONE)}`);
});
