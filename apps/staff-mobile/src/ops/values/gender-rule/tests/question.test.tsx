import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { mockCall } from '@ab/testing/mock-call';
import { palette, t } from '@ab/mobile-kit';
import {
  askMen,
  changeName,
  button,
  G,
  isResting,
  picked,
  press,
  RULE_PATH,
  SAVED,
  saves,
  serveValues,
} from '@/ops/values/gender-rule/testing/rule-screen';

const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, navigate: jest.fn() },
}));

beforeEach(() => serveValues(mockApi));

test('the looser answer is asked once more in a sheet of its own (R-OPEN-03)', async () => {
  const question = await askMen();
  expect(screen.queryByTestId('gender-rule-sheet')).toBeNull();
  expect(question.getByRole('header', { name: G.askTitle })).toBeTruthy();
  expect(question.getByRole('header', { name: G.whatChanges })).toBeTruthy();
  expect(question.getByTestId('two-people', { includeHiddenElements: true })).toHaveStyle({
    backgroundColor: palette.light.okSoft,
  });
  expect(question.getByTestId('rule-lines')).toHaveTextContent(
    [
      G.answerNow.replace('{value}', G.onlyWomen),
      G.answerNext.replace('{value}', G.menToo),
      G.looserBooking,
      G.looserFilter,
    ].join(''),
  );
  expect(question.getByText(G.askLead)).toBeTruthy();
  expect(question.getAllByRole('button').map((b) => b.props.accessibilityLabel)).toEqual([
    G.askYes,
    t.common.cancel,
  ]);
  expect(mockApi.writes()).toEqual([]);
});

test.each([
  ['cancel', () => press(t.common.cancel)],
  ['a drag down', () => fireEvent(screen.getByTestId('allow-men-sheet'), 'dismiss')],
])('%s sends nothing and comes back to the answer as it was picked', async (_name, leave) => {
  await askMen();
  await leave();
  expect(await screen.findByTestId('gender-rule-sheet')).toBeTruthy();
  expect(screen.queryByTestId('allow-men-sheet')).toBeNull();
  expect(picked()).toHaveTextContent(G.menToo);
  expect(isResting(t.common.save)).toBe(false);
  expect(mockApi.writes()).toEqual([]);
});

test('its yes saves the looser answer as confirmed, and both sheets are gone', async () => {
  saves(mockApi, { on: false });
  await askMen();
  await press(G.askYes);
  expect(await screen.findByText(SAVED)).toBeTruthy();
  expect(mockApi.writes()).toEqual([
    { method: 'PUT', path: RULE_PATH, body: { on: false, seen: true, confirmed: true } },
  ]);
  await waitFor(() => expect(screen.queryByTestId('allow-men-sheet')).toBeNull());
  expect(screen.queryByTestId('gender-rule-sheet')).toBeNull();
  expect(button(changeName(G.menToo))).toBeTruthy();
});

test('while the yes is on its way it cannot be sent twice', async () => {
  mockApi.onWrite(() => new Promise(() => undefined));
  await askMen();
  await press(G.askYes);
  await waitFor(() => expect(isResting(G.askYes)).toBe(true));
  await press(G.askYes);
  expect(mockApi.writes()).toHaveLength(1);
});
