import { Button, t } from '@ab/web-kit';
import type { NumberButtonsProps } from './NumberButtons.types';

const a = t.numbers.actions;

export function NumberButtons({
  view,
  pending,
  onEdit,
  onToggle,
  onAsk,
  onDelete,
}: NumberButtonsProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" variant="secondary" onClick={onEdit}>
        {a.edit}
      </Button>
      <Button size="sm" variant="secondary" disabled={pending} onClick={onToggle}>
        {view.enabled ? a.disable : a.enable}
      </Button>
      {view.is_default && (
        <Button
          size="sm"
          variant="ghost"
          disabled={pending}
          onClick={() => onAsk({ is_default: false }, a.confirmUnsetDefault)}
        >
          {a.unsetDefault}
        </Button>
      )}
      {view.enabled && !view.is_default && (
        <Button
          size="sm"
          variant="ghost"
          disabled={pending}
          onClick={() => onAsk({ is_default: true }, a.confirmMakeDefault)}
        >
          {a.makeDefault}
        </Button>
      )}
      {!view.enabled && (
        <Button size="sm" variant="danger-quiet" onClick={onDelete}>
          {a.delete}
        </Button>
      )}
    </div>
  );
}
