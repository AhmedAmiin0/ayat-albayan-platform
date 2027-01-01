import { screen, within } from '@testing-library/react-native';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/mobile-kit';
import {
  changeName,
  G,
  RULE_PATH,
  serveValues,
} from '@/ops/values/gender-rule/testing/rule-screen';
import { groupKeys, groupLabel } from '@/ops/values/lib/value-groups';
import { ValuesScreen } from '@/ops/values/screens/ValuesScreen';
import { settings } from '@/ops/shared/fixtures';
import { renderWithQuery } from '@/test/query';

const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, navigate: jest.fn() },
}));

const SWITCH_WORDS = [t.mobileAdmin.settings.on, t.mobileAdmin.settings.off];
const chipName = (group: Parameters<typeof groupLabel>[0]) =>
  `${groupLabel(group)} ${groupKeys(group).length}`;

test('the row stands first in «الجدول والحلقات», and its own chip is gone (R-OPEN-03)', async () => {
  serveValues(mockApi);
  await renderWithQuery(<ValuesScreen />);
  const row = await screen.findByRole('button', { name: changeName(G.onlyWomen) });
  const rows = screen.getAllByRole('button', { name: /«.+»: / });
  expect(rows[0]).toBe(row);
  expect(screen.getByRole('radio', { checked: true })).toHaveTextContent(chipName('schedule'));
  expect(groupKeys('schedule')).toHaveLength(7);
  expect(screen.queryByRole('radio', { name: new RegExp(G.onlyWomen) })).toBeNull();
  expect(screen.queryByText(t.mobileValues.owned)).toBeNull();
});

test.each([
  [true, G.onlyWomen],
  [false, G.menToo],
])(
  'for a system admin the row says its answer and that it can be changed (%s)',
  async (on, says) => {
    serveValues(mockApi, { on });
    await renderWithQuery(<ValuesScreen />);
    const row = await screen.findByRole('button', { name: changeName(says) });
    expect(within(row).getByText(says)).toBeTruthy();
    for (const word of SWITCH_WORDS) expect(within(row).queryByText(word)).toBeNull();
  },
);

test.each([
  [true, G.onlyWomen],
  [false, G.menToo],
])('for anybody else the same row only reads its answer (%s)', async (on, says) => {
  serveValues(mockApi, { on, may_change: false });
  await renderWithQuery(<ValuesScreen />);
  const row = await screen.findByRole('button', { name: `${G.name}: ${says}` });
  expect(within(row).getByText(says)).toBeTruthy();
  expect(screen.queryByRole('button', { name: changeName(says) })).toBeNull();
});

test('while the rule cannot be read the row says the answer of the settings', async () => {
  serveValues(mockApi);
  mockApi.answer('GET', '/settings', { ...settings, gender_rule: false });
  mockApi.answer('GET', RULE_PATH, new Promise(() => undefined));
  await renderWithQuery(<ValuesScreen />);
  expect(await screen.findByRole('button', { name: `${G.name}: ${G.menToo}` })).toBeTruthy();
});
