import { useSelector } from '@tanstack/react-form';
import { useEffect } from 'react';
import type { AttemptStore } from './focus.types';

const PROBLEM = '[aria-invalid="true"], [role="alert"]';
const FIELD = 'input, select, textarea';

function show(problem: HTMLElement): void {
  if (problem.matches(FIELD)) problem.focus({ preventScroll: true });
  // jsdom has no scrollIntoView.
  if (typeof problem.scrollIntoView === 'function') problem.scrollIntoView({ block: 'center' });
}

/**
 * After a try that was refused, the first thing that is wrong comes into sight: a field takes the
 * focus, a line under the fields is only shown (it is read out by itself). A long form may be
 * scrolled anywhere when it is sent, and would seem to do nothing.
 */
export function useFirstProblem(formId: string, store: AttemptStore): void {
  const tries = useSelector(store, (s) => (s.isSubmitting ? 0 : s.submissionAttempts));
  useEffect(() => {
    if (tries === 0) return;
    const problem = document.getElementById(formId)?.querySelector<HTMLElement>(PROBLEM);
    if (problem) show(problem);
  }, [formId, tries]);
}
