import { Button } from '@ab/web-kit/components/ui/form/Button';
import type { ChipButtonProps } from './ChipButton.types';
import { useChipButton } from './use-chip-button';

export function ChipButton(props: ChipButtonProps) {
  const c = useChipButton(props);
  return (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      aria-haspopup="dialog"
      aria-label={c.label}
      data-testid="book-chip"
      className="min-h-11 self-start rounded-full"
      onClick={props.room.sheet.show}
    >
      <span className="max-w-60 truncate font-semibold">{c.title}</span>
      <span aria-hidden="true">▾</span>
    </Button>
  );
}
