import { Button } from '@ab/web-kit/components/ui/form/Button';
import { FormAlert } from '@ab/web-kit/components/ui/form/FormAlert';
import type { FormFrameProps } from './FormFrame.types';
import { useFormFrame } from './use-form-frame';

/** A web form of the kit: its fields, each issue no field shows, then its one submit button. */
export function FormFrame({ variant, children, ...state }: FormFrameProps) {
  const frame = useFormFrame(state);
  return (
    <form noValidate className="grid gap-4" onSubmit={frame.submit}>
      {children}
      {frame.lines.map((line) => (
        <FormAlert key={line}>{line}</FormAlert>
      ))}
      <Button
        type="submit"
        variant={variant}
        disabled={frame.off}
        aria-busy={frame.busy || undefined}
        className="justify-self-start"
      >
        {frame.label}
      </Button>
    </form>
  );
}
