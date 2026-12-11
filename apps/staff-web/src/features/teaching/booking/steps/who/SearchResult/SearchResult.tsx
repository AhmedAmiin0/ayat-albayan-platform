import { Button, Ltr, t } from '@ab/web-kit';
import type { SearchResultProps } from './SearchResult.types';

/** One found student: open their own booking, or add them to this group lesson (R-SCH-06). */
export function SearchResult({ row, onOpen, onAdd }: SearchResultProps) {
  return (
    <div role="group" aria-label={row.name} className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="ghost"
        onClick={onOpen}
        className="min-w-0 flex-1 justify-start gap-2.5 whitespace-normal text-start text-ink"
      >
        <span className="font-semibold">{row.name}</span>
        {row.code && <Ltr className="text-xs text-ink-3">{row.code}</Ltr>}
        <span className="text-xs font-normal text-ink-3">{row.guardian_name}</span>
      </Button>
      {onAdd && (
        <Button type="button" variant="secondary" size="sm" onClick={onAdd}>
          {t.booking.addToLesson}
        </Button>
      )}
    </div>
  );
}
