import { formLines } from '@ab/client-core';
import { useSelector } from '@tanstack/react-form';
import { formErrorText } from '../error-text';
import { useFormContext } from '../form-context';
import type { FormFrameState } from './FormFrame.types';

/** The frame's lines, its button state and a submit that never runs twice at once. */
export function useFormFrame({ changesOnly, messages }: FormFrameState) {
  const form = useFormContext();
  const busy = useSelector(form.store, (s) => s.isSubmitting);
  const unchanged = useSelector(form.store, (s) => s.isDefaultValue);
  const formErrors = useSelector(form.store, (s): unknown => s.errorMap.onSubmit);
  const lines = formLines(formErrors, (found) => formErrorText(found, messages));
  const submit = () => {
    if (form.state.isSubmitting) return;
    void form.handleSubmit();
  };
  return { busy, off: changesOnly === true && unchanged, lines, submit };
}
