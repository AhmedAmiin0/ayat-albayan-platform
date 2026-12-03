import { formLines } from '@ab/client-core';
import { useSelector } from '@tanstack/react-form';
import { formErrorText } from '@ab/web-kit/lib/form/error-text';
import { useFormContext } from '@ab/web-kit/lib/form/form-context';
import type { FormFrameState, SubmitLike } from './FormFrame.types';

/**
 * The button's label and state, the form line, and a submit that stops the browser's own one and
 * never runs twice at once.
 */
export function useFormFrame({ submitLabel, busyLabel, changesOnly, messages }: FormFrameState) {
  const form = useFormContext();
  const submit = (event: SubmitLike) => {
    event.preventDefault();
    if (form.state.isSubmitting) return;
    void form.handleSubmit();
  };
  const busy = useSelector(form.store, (s) => s.isSubmitting);
  const unchanged = useSelector(form.store, (s) => s.isDefaultValue);
  const submitError = useSelector(form.store, (s): unknown => s.errorMap.onSubmit);
  return {
    submit,
    busy,
    off: busy || (changesOnly === true && unchanged),
    label: busy ? (busyLabel ?? submitLabel) : submitLabel,
    lines: formLines(submitError, (issues) => formErrorText(issues, messages)),
  };
}
