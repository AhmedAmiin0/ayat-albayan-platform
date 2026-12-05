import { useSubmitState, type SubmitStateInput } from '@ab/web-kit/lib/form/submit-state';

/** The outside button's label and state; the frame it names owns the submit itself. */
export function useFormSubmit(state: SubmitStateInput) {
  return useSubmitState(state);
}
