import type { GenderRuleView } from '@ab/settings';
import type { MockCall } from '@ab/testing/mock-call';
import { byPath } from '@ab/testing/mock-call';
import { t } from '@ab/mobile-kit';
import { fireEvent, screen, within } from '@testing-library/react-native';
import { ValuesScreen } from '@/ops/values/screens/ValuesScreen';
import { aRule } from '@/ops/values/testing/gender-rule.builder';
import { valuesAnswer, WRITER } from '@/ops/values/testing/values-fixtures';
import { renderWithQuery } from '@/test/query';

// Shared by the tests of the rule's row; each file mocks the api and the router.

export const G = t.genderRule;
export const RULE_PATH = '/settings/gender-rule';
export const SAVED = t.settingsValues.savedNamed.replace('{name}', G.name);

/** GET /settings/gender-rule answers this from now on. */
export const serveRule = (api: MockCall, rule: Partial<GenderRuleView> = {}) =>
  api.answer('GET', RULE_PATH, aRule(rule));

/** The settings page of a person who may write the other values, with this rule. */
export function serveValues(api: MockCall, rule: Partial<GenderRuleView> = {}): void {
  api.reset();
  api.onRead(byPath(valuesAnswer(WRITER)));
  serveRule(api, rule);
}

/** The server takes the next save: what it answers, it also serves from then on. */
export const saves = (api: MockCall, now: Partial<GenderRuleView>) =>
  api.onWrite(() => {
    serveRule(api, now);
    return aRule(now);
  });

/** The server refuses the next save, and serves this rule from then on. */
export const refuses = (api: MockCall, error: Error, now: Partial<GenderRuleView> = {}) =>
  api.onWrite(() => {
    serveRule(api, now);
    throw error;
  });

/** The row's name while this answer is saved and the reader may change it. */
export const changeName = (answer: string): string =>
  t.mobileValues.edit.replace('{label}', G.name).replace('{value}', answer);

/** Opens the rule's sheet from its row. */
export async function openRule(answer: string = G.onlyWomen) {
  await renderWithQuery(<ValuesScreen />);
  await fireEvent.press(await screen.findByRole('button', { name: changeName(answer) }));
  return ruleSheet();
}

export const ruleSheet = () => within(screen.getByTestId('gender-rule-sheet'));
export const button = (name: string) => screen.getByRole('button', { name });
export const isResting = (name: string) => Boolean(button(name).props.accessibilityState?.disabled);
export const press = (name: string) => fireEvent.press(button(name));
export const pick = (answer: string) =>
  fireEvent.press(screen.getByRole('radio', { name: answer }));

/** The answer the sheet shows as picked. */
export const picked = () => ruleSheet().getByRole('radio', { checked: true });

/** Picks the looser answer and saves it: the question's own sheet. */
export async function askMen() {
  await openRule();
  await pick(G.menToo);
  await press(t.common.save);
  return within(await screen.findByTestId('allow-men-sheet'));
}
