import { useSelector } from '@tanstack/react-form';
import { z } from 'zod';
import { formErrorText } from '@ab/web-kit/lib/form/error-text';
import { useFormContext } from '@ab/web-kit/lib/form/form-context';
import type { FormFrameState, SubmitLike } from './FormFrame.types';

// The form part of the submit check's result: issues no mounted field shows, by path.
const formLineSchema = z.record(z.string(), z.array(z.unknown()));

const isText = (line: string | undefined): line is string => line !== undefined;

/** The frame's lines, its button state and a submit that never runs twice at once. */
export function useFormFrame({ changesOnly, messages }: FormFrameState) {
  const form = useFormContext();
  const busy = useSelector(form.store, (s) => s.isSubmitting);
  const unchanged = useSelector(form.store, (s) => s.isDefaultValue);
  const formErrors = useSelector(form.store, (s): unknown => s.errorMap.onSubmit);
  const issues = formLineSchema.safeParse(formErrors).data ?? {};
  const lines = Object.values(issues)
    .map((found) => formErrorText(found, messages))
    .filter(isText);
  const submit = (event: SubmitLike) => {
    event.preventDefault();
    if (form.state.isSubmitting) return;
    void form.handleSubmit();
  };
  return { busy, off: busy || (changesOnly === true && unchanged), lines, submit };
}
