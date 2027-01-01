import { ApiError } from '@ab/client-core';
import { screen, waitFor } from '@testing-library/react-native';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/mobile-kit';
import {
  askMen,
  button,
  G,
  isResting,
  openRule,
  pick,
  picked,
  press,
  refuses,
  ruleSheet,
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

test('somebody changed it meanwhile: the new value is said and the choice stays', async () => {
  serveValues(mockApi);
  refuses(mockApi, new ApiError(409, { code: 'gender_rule_changed' }), { on: false });
  await askMen();
  await press(G.askYes);
  expect(await screen.findByRole('alert')).toHaveTextContent(
    G.changedMeanwhile.replace('{value}', G.menToo),
  );
  expect(screen.queryByTestId('allow-men-sheet')).toBeNull();
  expect(picked()).toHaveTextContent(G.menToo);
  await waitFor(() => expect(isResting(t.common.save)).toBe(true));
  await pick(G.onlyWomen);
  expect(screen.queryByRole('alert')).toBeNull();
});

test('a right that was taken away: who may, once, and neither answers nor a button', async () => {
  serveValues(mockApi);
  refuses(mockApi, new ApiError(403, { code: 'system_admin_only' }), { may_change: false });
  await askMen();
  await press(G.askYes);
  expect(await screen.findByText(G.holder)).toBeTruthy();
  const sheet = ruleSheet();
  await waitFor(() => expect(sheet.queryByRole('radio')).toBeNull());
  expect(sheet.getAllByText(G.holder)).toHaveLength(1);
  expect(sheet.getByText(G.onlyWomen)).toBeTruthy();
  expect(sheet.queryByRole('button')).toBeNull();
  expect(button(`${G.name}: ${G.onlyWomen}`)).toBeTruthy();
});

test('anything else is «تعذّر حفظ القيمة», and «حفظ» may be pressed again', async () => {
  serveValues(mockApi, { on: false });
  refuses(mockApi, new ApiError(500, null), { on: false });
  await openRule(G.menToo);
  await pick(G.onlyWomen);
  await press(t.common.save);
  expect(await screen.findByRole('alert')).toHaveTextContent(t.mobileValues.saveFailed);
  expect(isResting(t.common.save)).toBe(false);
  await press(t.common.save);
  await waitFor(() => expect(mockApi.writes()).toHaveLength(2));
});
