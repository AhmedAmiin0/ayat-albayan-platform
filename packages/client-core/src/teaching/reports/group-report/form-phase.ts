import type { FormPhase, FormSends } from './group-report.types';

const FIRST = { pending: 'sending', failed: 'failed' } as const;
const AGAIN = { pending: 'resending', failed: 'editFailed' } as const;

/** What the row says of a form; null: nothing but sent or missing. */
export function formPhase({ sent, pending, failed, unsaved }: FormSends): FormPhase | null {
  const phases = sent ? AGAIN : FIRST;
  if (pending) return phases.pending;
  if (failed) return phases.failed;
  return unsaved ? 'edited' : null;
}

/** An open edit whose body is no longer the one that was sent. */
export const unsentEdit = (editing: boolean, typed: object, saved: object): boolean =>
  editing && JSON.stringify(typed) !== JSON.stringify(saved);
