import { Button } from '@ab/web-kit/components/ui/form/Button';
import { FormAlert } from '@ab/web-kit/components/ui/form/FormAlert';
import type { RingButtonProps } from './RingButton.types';
import { ringButtonFace } from './ring-button.helpers';

/**
 * Ring the other side into the lesson (docs/79 §2): drawn only while the server's gate allows
 * it or the day's rings are spent; the last ring's outcome, the rings left or the day's limit,
 * and a refused press sit under it.
 */
export function RingButton(p: RingButtonProps) {
  const { label, named, status, hint, disabled } = ringButtonFace(p);
  if (!p.view.show) return null;
  return (
    <div className="grid gap-1.5">
      <Button
        type="button"
        variant="secondary"
        size="lg"
        aria-label={named}
        disabled={disabled}
        onClick={p.onRing}
      >
        {label}
      </Button>
      {status && (
        <p role="status" className="text-xs text-ink-2">
          {status}
        </p>
      )}
      {hint && <p className="text-xs text-ink-2">{hint}</p>}
      {p.refusal && <FormAlert>{p.refusal}</FormAlert>}
    </div>
  );
}
