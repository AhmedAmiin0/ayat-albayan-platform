import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { byPath, mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/mobile-kit';
import {
  changeName,
  G,
  isResting,
  openRule,
  pick,
  picked,
  press,
  RULE_PATH,
  ruleSheet,
  serveRule,
  serveValues,
} from '@/ops/values/gender-rule/testing/rule-screen';
import { ValuesScreen } from '@/ops/values/screens/ValuesScreen';
import { aRule } from '@/ops/values/testing/gender-rule.builder';
import { valuesAnswer, WRITER } from '@/ops/values/testing/values-fixtures';
import { renderWithQuery } from '@/test/query';

const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, navigate: jest.fn() },
}));

const V = t.settingsValues;
const HERS = G.stricterGirls.replace('{n}', '4');
const NOT_HERE = [
  V.resetDefault,
  V.restorePrevious,
  t.mobileValues.description.edit,
  new RegExp(t.mobileValues.defaultValue.replace('{value}', '')),
];

test('opens with the saved answer, the last change at its foot, and «حفظ» rests', async () => {
  serveValues(mockApi, {
    girls_with_man: 4,
    changed: { at: '2026-10-05T10:00:00Z', by: 'سارة' },
  });
  const sheet = await openRule();
  expect(sheet.getByRole('header', { name: G.name })).toBeTruthy();
  expect(picked()).toHaveTextContent(G.onlyWomen);
  expect(sheet.getAllByRole('radio')).toHaveLength(2);
  expect(sheet.getByText(HERS)).toBeTruthy();
  const foot = t.config.changedBy.replace('{at}', '.*2026.*').replace('{name}', 'سارة');
  expect(sheet.getByText(new RegExp(`^${foot}$`))).toBeTruthy();
  expect(isResting(t.common.save)).toBe(true);
  for (const word of NOT_HERE) expect(sheet.queryByText(word)).toBeNull();
});

test('a change by nobody we can name says only when', async () => {
  serveValues(mockApi, { changed: { at: '2026-10-05T10:00:00Z', by: null } });
  const sheet = await openRule();
  expect(
    sheet.getByText(new RegExp(`^${t.config.changed.replace('{at}', '.*2026.*')}$`)),
  ).toBeTruthy();
});

test('never changed: its foot says so', async () => {
  serveValues(mockApi);
  expect((await openRule()).getByText(V.never)).toBeTruthy();
});

test('another answer says what changes and wakes «حفظ»; the saved one lets it rest again', async () => {
  serveValues(mockApi, { girls_with_man: 4 });
  const sheet = await openRule();
  await pick(G.menToo);
  expect(picked()).toHaveTextContent(G.menToo);
  expect(sheet.getByText(G.looserBooking)).toBeTruthy();
  expect(sheet.getByText(G.looserFilter)).toBeTruthy();
  expect(sheet.getByTestId('rule-lines').parent).toHaveProp('accessibilityLiveRegion', 'polite');
  expect(sheet.queryByText(HERS)).toBeNull();
  expect(isResting(t.common.save)).toBe(false);
  await pick(G.onlyWomen);
  expect(sheet.queryByText(G.looserBooking)).toBeNull();
  expect(isResting(t.common.save)).toBe(true);
  expect(mockApi.writes()).toEqual([]);
});

test('closed without saving, an answer that was only picked is gone', async () => {
  serveValues(mockApi);
  await openRule();
  await pick(G.menToo);
  await fireEvent(screen.getByTestId('gender-rule-sheet'), 'dismiss');
  expect(screen.queryByTestId('gender-rule-sheet')).toBeNull();
  await press(changeName(G.onlyWomen));
  expect(picked()).toHaveTextContent(G.onlyWomen);
  expect(mockApi.writes()).toEqual([]);
});

test('who may not change it reads the value and who may: no answers, no button', async () => {
  serveValues(mockApi, { on: false, may_change: false });
  await renderWithQuery(<ValuesScreen />);
  await fireEvent.press(await screen.findByRole('button', { name: `${G.name}: ${G.menToo}` }));
  const sheet = ruleSheet();
  expect(sheet.getByText(G.menToo)).toBeTruthy();
  expect(sheet.getByText(G.holder)).toBeTruthy();
  expect(sheet.queryByRole('radio')).toBeNull();
  expect(sheet.queryByRole('button')).toBeNull();
});

test('opened before the rule was read: busy, then its answers in the same sheet', async () => {
  serveValues(mockApi);
  const answer = Promise.withResolvers<unknown>();
  mockApi.answer('GET', RULE_PATH, answer.promise);
  await renderWithQuery(<ValuesScreen />);
  await fireEvent.press(await screen.findByRole('button', { name: `${G.name}: ${G.onlyWomen}` }));
  const waiting = ruleSheet().getByLabelText(t.common.loading);
  expect(waiting.props.accessibilityState).toEqual({ busy: true });
  answer.resolve(aRule());
  expect(await ruleSheet().findByText(V.never)).toBeTruthy();
  expect(ruleSheet().queryByLabelText(t.common.loading)).toBeNull();
});

test('a rule that could not be read says so and can be read again', async () => {
  serveValues(mockApi);
  const others = valuesAnswer(WRITER);
  mockApi.reset('read');
  mockApi.onRead(
    byPath((path) => (path === RULE_PATH ? Promise.reject(new Error('offline')) : others(path))),
  );
  await renderWithQuery(<ValuesScreen />);
  await fireEvent.press(await screen.findByRole('button', { name: `${G.name}: ${G.onlyWomen}` }));
  expect(await ruleSheet().findByRole('alert')).toHaveTextContent(t.common.error);
  serveRule(mockApi);
  await press(t.mobile.retry);
  await waitFor(() => expect(picked()).toHaveTextContent(G.onlyWomen));
});
