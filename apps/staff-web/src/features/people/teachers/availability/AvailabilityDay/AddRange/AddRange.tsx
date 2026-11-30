import { Button, Icon, IconButton, t } from '@ab/web-kit';
import type { AddRangeProps } from './AddRange.types';

export function AddRange({ empty, label, onAdd }: AddRangeProps) {
  if (empty) {
    return (
      <>
        <span className="me-1.5 text-xs text-ink-3">{t.availability.empty}</span>
        <Button variant="ghost" size="sm" aria-label={label} onClick={onAdd}>
          <Icon name="plus" />
          {t.availability.addSlot}
        </Button>
      </>
    );
  }
  return (
    <IconButton
      label={label}
      className="size-11 border border-dashed border-input text-lapis sm:size-[30px]"
      onClick={onAdd}
    >
      <Icon name="plus" />
    </IconButton>
  );
}
