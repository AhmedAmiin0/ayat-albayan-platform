import { screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { t, type } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { TagsScreen } from '@/inbox/leads/crm/contacts';
import {
  answerContacts,
  contactsClient,
  tagOf,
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

const G = t.crm.contacts.phone.tagsScreen;
const LONG = 'وسم'.repeat(20);

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  answerContacts(mockApi, { tags: [tagOf({ name: LONG })] });
});

test('a 60-character tag: its name drawn once, its tone named on the chip, both buttons kept', async () => {
  await renderWithQuery(<TagsScreen />, contactsClient());
  expect(await screen.findAllByText(LONG)).toHaveLength(1);
  expect(screen.getAllByText(G.tones.blue)).toHaveLength(2);
  expect(screen.getByRole('button', { name: G.editOne.replace('{name}', LONG) })).toBeTruthy();
  expect(screen.getByRole('button', { name: G.archiveOne.replace('{name}', LONG) })).toBeTruthy();
});

test('two names that share a long beginning each wrap in full, drawn once, buttons kept', async () => {
  const start = 'عملاء معرض الكتاب الدولي في الرياض ';
  const names = [`${start}الأول`, `${start}الثاني`];
  const tags = names.map((name, i) =>
    tagOf({ id: `c1000000-0000-4000-8000-00000000001${i}`, name }),
  );
  answerContacts(mockApi, { tags });
  await renderWithQuery(<TagsScreen />, contactsClient());
  for (const name of names) {
    const [line, ...again] = await screen.findAllByText(name);
    expect(again).toEqual([]);
    expect(line?.props.numberOfLines).toBeUndefined();
    expect(StyleSheet.flatten(line?.props.style).fontSize).toBe(type.size.body);
    expect(screen.getByRole('button', { name: G.editOne.replace('{name}', name) })).toBeTruthy();
    expect(screen.getByRole('button', { name: G.archiveOne.replace('{name}', name) })).toBeTruthy();
  }
});
