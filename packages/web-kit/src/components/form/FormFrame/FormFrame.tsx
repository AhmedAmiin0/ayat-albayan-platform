import { Button } from '@ab/web-kit/components/ui/form/Button';
import { FormAlert } from '@ab/web-kit/components/ui/form/FormAlert';
import { FrameActions } from './FrameActions';
import type { FormFrameProps } from './FormFrame.types';
import { useFormFrame } from './use-form-frame';

/** A web form of the kit: its fields, each issue no field shows, then its one submit button. */
export function FormFrame({ variant, label, actions, children, ...state }: FormFrameProps) {
  const frame = useFormFrame(state);
  return (
    <form noValidate aria-label={label} className="grid gap-4" onSubmit={frame.submit}>
      {children}
      {frame.lines.map((line) => (
        <FormAlert key={line}>{line}</FormAlert>
      ))}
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
    </form>
  );
}
