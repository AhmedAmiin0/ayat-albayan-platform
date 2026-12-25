import { useEffect } from 'react';

const INVALID = '[aria-invalid="true"]';
const PROBLEM = `${INVALID}, [role="alert"]`;
const FIELD = 'input, select, textarea';

/** An empty line waits for an error; one with a button is about a list that did not load. */
const saysWhy = (line: HTMLElement): boolean =>
  line.textContent !== '' && line.querySelector('button') === null;

function firstProblem(formId: string): HTMLElement | undefined {
  const found = document.getElementById(formId)?.querySelectorAll<HTMLElement>(PROBLEM) ?? [];
  return [...found].find((one) => one.matches(INVALID) || saysWhy(one));
}

/** The button is off while the send waits, and the browser then takes the focus from it. */
function giveFocusBack(formId: string): void {
  if (document.activeElement !== document.body) return;
  document
    .querySelector<HTMLElement>(`[type="submit"][form="${formId}"]`)
    ?.focus({ preventScroll: true });
}

function show(problem: HTMLElement): void {
  if (problem.matches(FIELD)) problem.focus({ preventScroll: true });
  // jsdom has no scrollIntoView.
  if (typeof problem.scrollIntoView === 'function') problem.scrollIntoView({ block: 'center' });
}

/**
 * After a try that was refused, the first thing that is wrong comes into sight: a field takes the
 * focus, a line under the fields is only shown (it is read out by itself) and the focus stays on
 * the button. A long form may be scrolled anywhere when it is sent, and would seem to do nothing.
 * `tries` is another number after each refusal, and 0 while there was none or one is on its way.
 */
export function useFirstProblem(formId: string, tries: number): void {
  useEffect(() => {
    if (tries === 0) return;
    const problem = firstProblem(formId);
    if (!problem) return;
    show(problem);
    giveFocusBack(formId);
  }, [formId, tries]);
}
