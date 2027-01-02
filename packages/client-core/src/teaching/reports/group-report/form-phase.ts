import type { FormPhase, FormSends } from './group-report.types';

type Busy = 'pending' | 'failedUnsaved' | 'failed' | 'refused' | 'unsaved';

const FIRST: Record<Busy, FormPhase> = {
  pending: 'sending',
  failedUnsaved: 'failedUnsaved',
  failed: 'failed',
  refused: 'refused',
  unsaved: 'unsaved',
};
const AGAIN: Record<Busy, FormPhase> = {
  pending: 'resending',
  failedUnsaved: 'editFailed',
  failed: 'editFailed',
  refused: 'editRefused',
  unsaved: 'edited',
};

const RULES: readonly (readonly [Busy, (form: FormSends) => boolean | undefined])[] = [
  ['pending', (f) => f.pending],
  ['failedUnsaved', (f) => f.failed && f.unsaved],
  ['failed', (f) => f.failed],
  ['refused', (f) => f.unsaved && f.refused],
  ['unsaved', (f) => f.unsaved],
];

/** What the row says of a form, the first that holds; null: nothing but sent or missing. */
export function formPhase(form: FormSends): FormPhase | null {
  const busy = RULES.find(([, holds]) => holds(form))?.[0];
  return busy ? (form.sent ? AGAIN : FIRST)[busy] : null;
}

/** An open edit whose body is no longer the one that was sent. */
export const unsentEdit = (editing: boolean, typed: object, saved: object): boolean =>
  editing && JSON.stringify(typed) !== JSON.stringify(saved);
