import { Button, t } from '@ab/web-kit';
import type { NumberButtonsProps } from './NumberButtons.types';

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
        {t.numbers.actions.edit}
      </Button>
      <Button size="sm" variant="secondary" disabled={pending} onClick={onToggle}>
        {view.enabled ? t.numbers.actions.disable : t.numbers.actions.enable}
      </Button>
      {view.is_default && (
        <Button
          size="sm"
          variant="ghost"
          disabled={pending}
          onClick={() => onAsk({ is_default: false }, t.numbers.actions.confirmUnsetDefault)}
        >
          {t.numbers.actions.unsetDefault}
        </Button>
      )}
      {view.enabled && !view.is_default && (
        <Button
          size="sm"
          variant="ghost"
          disabled={pending}
          onClick={() => onAsk({ is_default: true }, t.numbers.actions.confirmMakeDefault)}
        >
          {t.numbers.actions.makeDefault}
        </Button>
      )}
      {!view.enabled && (
        <Button size="sm" variant="danger-quiet" onClick={onDelete}>
          {t.numbers.actions.delete}
        </Button>
      )}
    </div>
  );
}
