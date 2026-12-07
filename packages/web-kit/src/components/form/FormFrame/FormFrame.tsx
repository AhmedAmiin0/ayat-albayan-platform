import { Button } from '@ab/web-kit/components/ui/form/Button';
import { FormAlert } from '@ab/web-kit/components/ui/form/FormAlert';
import { FrameActions } from './FrameActions';
import type { FormFrameProps } from './FormFrame.types';
import { useFormFrame } from './use-form-frame';

/**
 * A web form of the kit: its fields, each issue no field shows, then its submit button, unless a
 * FormSubmit sends it from a dialog's footer.
 */
export function FormFrame({ variant, label, actions, id, children, ...state }: FormFrameProps) {
  const frame = useFormFrame(state);
  return (
    <form noValidate id={id} aria-label={label} className="grid gap-4" onSubmit={frame.submit}>
      {children}
      {frame.lines.map((line) => (
        <FormAlert key={line}>{line}</FormAlert>
      ))}
      {frame.label !== undefined && (
        <FrameActions actions={actions}>
          <Button
            type="submit"
            variant={variant}
            disabled={frame.off}
            aria-busy={frame.busy || undefined}
            className="justify-self-start"
          >
            {frame.label}
          </Button>
        </FrameActions>
      )}
    </form>
  );
}
