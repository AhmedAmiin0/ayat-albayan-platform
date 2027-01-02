import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, within } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { LeaveScreen } from '@/teaching/stand-in';
import {
  candidate,
  coverList,
  FIRST,
  firstLesson,
  LEAVE_ID,
  SARA,
  standIns,
} from '@/teaching/stand-in/testing/leave.fixture';
import { createTestQueryClient, renderWithQuery, seedPublicConfig } from '@/test/query';

const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canDismiss: jest.fn(() => false), replace: jest.fn() },
  useLocalSearchParams: () => ({ id: 'f8000000-0000-4000-8000-000000000001' }),
}));

const M = t.hr.phone.lessons;
const C = t.hr.standIn;
const LIST = `/lessons/in-leave/${LEAVE_ID}`;

async function show(...rows: Parameters<typeof coverList>) {
  const client = createTestQueryClient();
  seedPublicConfig(client, { hr_leave_lessons_enabled: true });
  mockApi.answer('GET', LIST, coverList(...rows));
  await renderWithQuery(<LeaveScreen />, client);
  await screen.findByRole('button', { name: M.save });
}

const REGULAR = 'محمود علي';
/** The list was read before the hour and the decision is saved after it (docs/83 §5.7). */
async function saveLate(choice: 'cancel' | 'keep', told: boolean) {
  const first = firstLesson().build();
  const answer = { ...first.lesson, told };
  mockApi.answer('POST', `/lessons/${FIRST}/cancel`, [answer]);
  mockApi.answer('POST', `/lessons/${FIRST}/keep-in-leave`, { told });
  await show(first);
  await fireEvent.press(screen.getByRole('radio', { name: C.choices[choice] }));
  mockApi.answer('GET', LIST, coverList());
  await fireEvent.press(screen.getByRole('button', { name: M.save }));
  await screen.findByText(M.allDecided);
}
const familyGets = () => within(screen.getByTestId('family-gets'));

beforeEach(() => {
  mockApi.reset();
  const regular = candidate({ id: SARA, name: REGULAR, gender: 'male', is_regular: true });
  mockApi.onRead(() => standIns(candidate(), regular));
});

test('back to its own teacher: the words the family gets then, and who else is told', async () => {
  await show(firstLesson().build());
  expect(screen.getByText(C.told.stand_in)).toBeTruthy();
  await fireEvent.press(await screen.findByRole('radio', { name: new RegExp(REGULAR) }));
  expect(screen.getByText(C.toldGivenBack)).toBeTruthy();
  expect(screen.queryByText(C.told.stand_in)).toBeNull();
  expect(familyGets().getByText(/طالبة 1.*مع محمود علي\./)).toBeTruthy();
  expect(familyGets().queryByText(/هذه المرة فقط/)).toBeNull();
});

test('several students: it says that each family reads its own children only', async () => {
  await show(firstLesson().group(3).build());
  expect(familyGets().getByText(/تقرأ كل أسرة أسماء أبنائها فقط.*طالبة 1/)).toBeTruthy();
  expect(familyGets().queryByText(/طالبة 2/)).toBeNull();
});

test.each(['cancel', 'keep'] as const)('%s: after the save stands what the server did', async (choice) => {
  await saveLate(choice, false);
  expect(screen.getByText(C.untold[choice])).toBeTruthy();
  expect(screen.queryByText(M.savedAnd)).toBeNull();
});

test('everybody was told: it is saved, and no more is said', async () => {
  await saveLate('cancel', true);
  expect(screen.getByText(M.savedAnd)).toBeTruthy();
  expect(screen.queryByText(C.untold.cancel)).toBeNull();
});
