import { useSelector } from '@tanstack/react-form';
import { useFormContext } from './form-context';

export interface SubmitStateInput {
  label: string | undefined;
  busyLabel?: string | undefined;
  /** Off while every value is still its default: nothing to save yet. */
  changesOnly?: boolean | undefined;
  /** Off while the form says it cannot be sent yet (a rule it shows as the user types). */
  blocked?: boolean | undefined;
}

/** A form button's state: busy while the send is pending, off while busy, unchanged or blocked. */
export function useSubmitState({ label, busyLabel, changesOnly, blocked }: SubmitStateInput) {
  const form = useFormContext();
  const busy = useSelector(form.store, (s) => s.isSubmitting);
  const unchanged = useSelector(form.store, (s) => s.isDefaultValue);
  return {
    busy,
    off: busy || blocked === true || (changesOnly === true && unchanged),
    label: busy ? (busyLabel ?? label) : label,
  };
}
