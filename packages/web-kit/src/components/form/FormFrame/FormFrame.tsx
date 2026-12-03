import { Button } from '@ab/web-kit/components/ui/form/Button';
import { FormAlert } from '@ab/web-kit/components/ui/form/FormAlert';
import type { FormFrameProps } from './FormFrame.types';
import { useFormFrame } from './use-form-frame';

/** The fields, every issue no field shows, then the one submit button of the form. */
export function FormFrame({ submitLabel, busyLabel, children, ...p }: FormFrameProps) {
  const frame = useFormFrame({ changesOnly: p.changesOnly, messages: p.messages });
  return (
    <form noValidate className="grid gap-4" onSubmit={frame.submit}>
      {children}
      {frame.lines.map((line) => (
        <FormAlert key={line}>{line}</FormAlert>
      ))}
      <Button
        type="submit"
        variant={p.variant}
        disabled={frame.off}
        aria-busy={frame.busy || undefined}
        className="justify-self-start"
      >
        {frame.busy ? (busyLabel ?? submitLabel) : submitLabel}
      </Button>
    </form>
  );
}
