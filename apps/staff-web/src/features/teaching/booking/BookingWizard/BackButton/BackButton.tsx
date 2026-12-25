import { Button, t } from '@ab/web-kit';
import type { BackButtonProps } from './BackButton.types';

/** On the first step the caller's exit, else disabled. */
export function BackButton({ isFirst, exit, onBack }: BackButtonProps) {
  const leave = isFirst ? exit : undefined;
  return (
    <Button
      type="button"
      variant="ghost"
      disabled={isFirst && !leave}
      onClick={leave?.onExit ?? onBack}
    >
      {leave?.label ?? t.booking.back}
    </Button>
  );
}
