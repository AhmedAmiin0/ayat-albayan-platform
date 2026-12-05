import { formLines } from '@ab/client-core';
import { useSelector } from '@tanstack/react-form';
import { formErrorText } from '@ab/web-kit/lib/form/error-text';
import { useFormContext } from '@ab/web-kit/lib/form/form-context';
import { useSubmitState } from '@ab/web-kit/lib/form/submit-state';
import type { FormFrameState, SubmitLike } from './FormFrame.types';

/**
 * The button's label and state, the form line, and a submit that stops the browser's own one and
 * never runs twice at once, whichever button sends it.
 */
export function useFormFrame({ submitLabel, busyLabel, changesOnly, messages }: FormFrameState) {
  const form = useFormContext();
  const submit = (event: SubmitLike) => {
    event.preventDefault();
    if (form.state.isSubmitting) return;
    void form.handleSubmit();
  };
  const button = useSubmitState({ label: submitLabel, busyLabel, changesOnly });
  const submitError = useSelector(form.store, (s): unknown => s.errorMap.onSubmit);
  return {
    ...button,
    submit,
    lines: formLines(submitError, (issues) => formErrorText(issues, messages)),
  };
}
