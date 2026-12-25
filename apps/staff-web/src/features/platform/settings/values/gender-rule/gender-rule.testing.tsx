import type { GenderRuleView } from '@ab/settings';
import { t } from '@ab/web-kit';
import { fireEvent, screen, within } from '@testing-library/react';
import type { Mock } from 'vitest';
import { findRow } from '@/features/platform/settings/values/values-test-utils';

// Shared by the tests of the rule's row; each file mocks the api and the router.

export const G = t.genderRule;
export const RULE_PATH = '/settings/gender-rule';

/** The change button's name while this answer is saved. */
export const changeName = (answer: string): string =>
  G.changeNamed.replace('{name}', G.name).replace('{value}', answer);

/** From now on GET /settings/gender-rule answers this; every other path as before. */
export function serveRule(apiFetch: Mock, answer: () => Promise<GenderRuleView>): void {
  const routed = apiFetch.getMockImplementation();
  apiFetch.mockImplementation((path: string) =>
    path === RULE_PATH ? answer() : Promise.resolve(routed?.(path)),
  );
}

/** A press as a browser does it: the button has the focus before its click. */
function press(button: HTMLElement): void {
  button.focus();
  fireEvent.click(button);
}

/** Opens the drawer of the rule from its row. */
export async function openRule(answer: string = G.onlyWomen): Promise<HTMLElement> {
  const row = await findRow(G.name);
  press(await within(row).findByRole('button', { name: changeName(answer) }));
  return screen.getByRole('dialog', { name: G.name });
}

/** One of the drawer's controls by its word. */
export const control = (box: HTMLElement, name: string): HTMLButtonElement =>
  within(box).getByRole<HTMLButtonElement>('button', { name });

/** The answer the drawer shows as picked. */
export const picked = (box: HTMLElement): string[] =>
  within(box)
    .getAllByRole('button', { pressed: true })
    .map((b) => b.textContent);

/** The lines under the answers, or what the question says will happen. */
export const lines = (box: HTMLElement): string[] =>
  within(box)
    .queryAllByRole('listitem')
    .map((li) => li.textContent);

/** Picks the looser answer and saves it: the drawer, and the question over it. */
export async function askMen(): Promise<{ box: HTMLElement; question: HTMLElement }> {
  const box = await openRule();
  fireEvent.click(control(box, G.menToo));
  fireEvent.click(control(box, t.common.save));
  return { box, question: screen.getByRole('dialog', { name: G.askTitle }) };
}
