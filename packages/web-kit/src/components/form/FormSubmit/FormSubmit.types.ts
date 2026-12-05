import type { ButtonProps } from '@ab/web-kit/components/ui/form/Button';
import type { SubmitStateInput } from '@ab/web-kit/lib/form/submit-state.types';

/** The submit button of a FormFrame drawn outside it, such as in a dialog's footer. */
export interface FormSubmitProps extends Omit<SubmitStateInput, 'label'> {
  /** The `id` of the FormFrame it sends. */
  form: string;
  label: string;
  variant?: ButtonProps['variant'];
}
