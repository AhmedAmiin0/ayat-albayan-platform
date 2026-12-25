import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError } from '@ab/client-core';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/mobile-kit';
import {
  button,
  changeName,
  G,
  isResting,
  openRule,
  pick,
  picked,
  press,
  RULE_PATH,
  ruleSheet,
  SAVED,
  saves,
  serveRule,
  serveValues,
} from '@/ops/values/gender-rule/testing/rule-screen';
import { labelOf } from '@/ops/values/lib/value-text';
import { aRule } from '@/ops/values/testing/gender-rule.builder';

const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, navigate: jest.fn() },
}));

const V = t.settingsValues;

test('the stricter answer is saved at once: the sheet closes and the row says it', async () => {
  serveValues(mockApi, { on: false });
  saves(mockApi, { on: true });
  const sheet = await openRule(G.menToo);
  await pick(G.onlyWomen);
  expect(sheet.getByText(G.hint)).toBeTruthy();
  await press(t.common.save);
  expect(await screen.findByText(SAVED)).toBeTruthy();
  expect(mockApi.writes()).toEqual([
    { method: 'PUT', path: RULE_PATH, body: { on: true, seen: false, confirmed: false } },
  ]);
  expect(screen.queryByTestId('allow-men-sheet')).toBeNull();
  await waitFor(() => expect(screen.queryByTestId('gender-rule-sheet')).toBeNull());
  expect(button(changeName(G.onlyWomen))).toBeTruthy();
});

test('while it is being saved «حفظ» rests and the answers stay', async () => {
  serveValues(mockApi, { on: false });
  mockApi.onWrite(() => new Promise(() => undefined));
  await openRule(G.menToo);
  await pick(G.onlyWomen);
  await press(t.common.save);
  await waitFor(() => expect(isResting(V.saving)).toBe(true));
  expect(button(V.saving).props.accessibilityState).toMatchObject({ busy: true });
  await press(V.saving);
  await pick(G.menToo);
  expect(picked()).toHaveTextContent(G.onlyWomen);
  expect(mockApi.writes()).toHaveLength(1);
});

/** Saves the stricter answer and closes the sheet before the server has answered. */
async function closedWhileSaving() {
  const answer = Promise.withResolvers<unknown>();
  serveValues(mockApi, { on: false });
  mockApi.onWrite(() => answer.promise);
  await openRule(G.menToo);
  await pick(G.onlyWomen);
  await press(t.common.save);
  await waitFor(() => expect(isResting(V.saving)).toBe(true));
  await fireEvent(screen.getByTestId('gender-rule-sheet'), 'dismiss');
  return answer;
}

test('closed while it is saved: «تم حفظ» still comes, and another sheet stays open', async () => {
  const { resolve } = await closedWhileSaving();
  const other = labelOf('booking_horizon_weeks');
  await fireEvent.press(screen.getByRole('button', { name: new RegExp(`«${other}»`) }));
  serveRule(mockApi, { on: true });
  resolve(aRule({ on: true }));
  expect(await screen.findByText(SAVED)).toBeTruthy();
  expect(screen.getByTestId('value-sheet')).toBeTruthy();
});

test('closed while it is saved and then refused: opened again, it says so', async () => {
  const { reject } = await closedWhileSaving();
  reject(new ApiError(500, null));
  await waitFor(() => expect(mockApi.reads().filter((r) => r.path === RULE_PATH)).toHaveLength(2));
  await press(changeName(G.menToo));
  expect(await ruleSheet().findByRole('alert')).toHaveTextContent(t.mobileValues.saveFailed);
  expect(picked()).toHaveTextContent(G.onlyWomen);
});
