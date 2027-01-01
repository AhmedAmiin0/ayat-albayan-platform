import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import type { GenderRuleView } from '@ab/settings';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/mobile-kit';
import {
  button,
  G,
  openRule,
  pick,
  press,
  RULE_PATH,
  SAVED,
  serveRule,
  serveValues,
} from '@/ops/values/gender-rule/testing/rule-screen';
import { settings } from '@/ops/shared/fixtures';
import { groupLabel } from '@/ops/values/lib/value-groups';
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

const HORIZON = labelOf('booking_horizon_weeks');
const HORIZON_SAVED = {
  ...settings,
  booking_horizon_weeks: 8,
  saved: ['booking_horizon_weeks'],
  moved: [],
  invalid: [],
};

/** Turns the rule on again; the server answers with this and serves it from then on. */
async function saveStricter(now: Partial<GenderRuleView> = {}) {
  serveValues(mockApi, { on: false });
  mockApi.onWrite(({ path }) => {
    if (path !== RULE_PATH) return HORIZON_SAVED;
    serveRule(mockApi, now);
    return aRule(now);
  });
  await openRule(G.menToo);
  await pick(G.onlyWomen);
  await press(t.common.save);
  await screen.findByText(SAVED);
}

test('girls whom a man still teaches: «تم حفظ» with the way to them, and no undo', async () => {
  await saveStricter({ girls_with_man: 3 });
  expect(button(G.showGirls)).toBeTruthy();
  expect(screen.queryByRole('button', { name: t.settingsValues.undo })).toBeNull();
});

test('nobody waits for a woman: the words alone', async () => {
  await saveStricter();
  expect(screen.queryByRole('button', { name: G.showGirls })).toBeNull();
});

test('another group: the message goes, as after every other value', async () => {
  await saveStricter({ girls_with_man: 3 });
  await fireEvent.press(screen.getByRole('radio', { name: new RegExp(groupLabel('accounts')) }));
  expect(screen.queryByText(SAVED)).toBeNull();
  expect(screen.queryByRole('button', { name: G.showGirls })).toBeNull();
});

test('one message at a time: a value saved afterwards takes its place', async () => {
  await saveStricter({ girls_with_man: 3 });
  await fireEvent.press(await screen.findByRole('button', { name: new RegExp(`«${HORIZON}»`) }));
  await fireEvent.changeText(screen.getByLabelText(HORIZON), '8');
  await press(t.config.custom.save);
  expect(await screen.findByText(t.config.custom.saved)).toBeTruthy();
  await waitFor(() => expect(screen.queryByText(SAVED)).toBeNull());
  expect(screen.queryByRole('button', { name: G.showGirls })).toBeNull();
});
