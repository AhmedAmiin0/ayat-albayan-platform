import { useSelector } from '@tanstack/react-form';
import { useFormContext } from './form-context';
import type { SubmitStateInput } from './submit-state.types';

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
