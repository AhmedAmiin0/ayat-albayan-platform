import { Button, t } from '@ab/web-kit';
import { useFocusOnMount } from './use-focus-on-mount';

const P = t.staffPhoto;

export interface RemoveConfirmProps {
  /** Whose photo: named in the question. */
  name: string;
  pending: 'upload' | 'remove' | null;
  onRemove: () => void;
  onCancel: () => void;
}

/** Focus moves to the danger button so keyboard and screen-reader users land on the answer. */
export function RemoveConfirm({ name, pending, onRemove, onCancel }: RemoveConfirmProps) {
  const danger = useFocusOnMount<HTMLButtonElement>();
  const busy = pending !== null;
  return (
    <div
      role="group"
      aria-label={P.remove}
      className="grid gap-2 rounded-md border border-rule bg-sunk p-3"
    >
      <p className="text-sm text-pretty text-ink">{P.confirmRemove.replace('{name}', name)}</p>
      <div className="flex flex-wrap gap-2">
        <Button
          ref={danger}
          type="button"
          variant="danger"
          size="sm"
          disabled={busy}
          onClick={onRemove}
        >
          {pending === 'remove' ? P.removing : P.remove}
        </Button>
        <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={onCancel}>
          {t.common.cancel}
        </Button>
      </div>
    </div>
  );
}
