import { Button } from '@ab/web-kit/components/ui/form/Button';
import type { FormSubmitProps } from './FormSubmit.types';
import { useFormSubmit } from './use-form-submit';

/** Sends the FormFrame it names; the frame's own submit handler checks, sends and guards. */
export function FormSubmit({ form, variant, ...state }: FormSubmitProps) {
  const button = useFormSubmit(state);
  return (
    <Button
      type="submit"
      form={form}
      variant={variant}
      disabled={button.off}
      aria-busy={button.busy || undefined}
    >
      {button.label}
    </Button>
  );
}
