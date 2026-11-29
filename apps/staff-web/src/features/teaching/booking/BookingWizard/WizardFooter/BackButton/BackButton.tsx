import { Button, t } from '@ab/web-kit';
import type { BackButtonProps } from './BackButton.types';

/** On the first step the caller's exit, else disabled. */
export function BackButton({ first, exit, onBack }: BackButtonProps) {
  const leave = first ? exit : undefined;
  return (
    <Button
      type="button"
      variant="ghost"
      disabled={first && !leave}
      onClick={leave ? leave.onExit : onBack}
    >
      {leave ? leave.label : t.booking.back}
    </Button>
  );
}
