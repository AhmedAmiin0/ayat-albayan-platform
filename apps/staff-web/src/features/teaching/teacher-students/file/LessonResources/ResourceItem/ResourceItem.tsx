import { Button, FormAlert, InlineConfirm } from '@ab/web-kit';
import type { ResourceItemProps } from './ResourceItem.types';
import { useResourceItem } from './use-resource-item';

/** A material row: its title as the teacher gave it, its kind, open and delete. */
export function ResourceItem(p: ResourceItemProps) {
  const v = useResourceItem(p);
  return (
    <li className="flex flex-wrap items-center gap-2 border-b border-rule py-2 last:border-b-0">
      <div className="grid min-w-0 flex-1 gap-0.5">
        <p dir="auto" className="truncate text-sm font-semibold">
          {p.resource.title}
        </p>
        <p className="text-xs text-ink-3">{v.kind}</p>
      </div>
      {v.canOpen && (
        <Button type="button" variant="secondary" size="sm" onClick={v.open}>
          {v.words.open}
        </Button>
      )}
      <Button
        type="button"
        variant="danger-quiet"
        size="sm"
        aria-label={v.removeLabel}
        onClick={v.ask}
      >
        {v.words.remove}
      </Button>
      {v.asking && (
        <div className="grid w-full gap-2">
          <InlineConfirm
            message={v.removeLabel}
            confirmLabel={v.words.remove}
            tone="danger"
            busy={v.removing}
            onConfirm={v.confirm}
            onCancel={v.close}
          />
          {v.error && <FormAlert>{v.error}</FormAlert>}
        </div>
      )}
    </li>
  );
}
