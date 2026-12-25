import { Button } from '@ab/web-kit';
import type { StageRowProps } from './StageRow.types';

/** One stage: a plain row with its reason when closed, else a button (with what it opens). */
export function StageRow({ row, disabled, onPick }: StageRowProps) {
  if (row.text !== null)
    return (
      <li className="grid gap-0.5 rounded-md border border-rule px-3 py-2">
        <span className="font-semibold wrap-anywhere">{row.label}</span>
        {row.text !== '' && <span className="text-sm text-ink-2">{row.text}</span>}
      </li>
    );
  return (
    <li className="grid gap-1" data-move-stage={row.move.stage}>
      <Button
        variant="secondary"
        disabled={disabled}
        onClick={() => onPick(row)}
        className="justify-start"
      >
        {row.label}
      </Button>
      {row.opens !== null && <span className="ps-1 text-xs text-ink-2">{row.opens}</span>}
      {row.note !== null && <span className="ps-1 text-xs text-ink-3">{row.note}</span>}
    </li>
  );
}
