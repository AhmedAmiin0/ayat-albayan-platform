import { Button, t } from '@ab/web-kit';
import type { RepliesEmptyProps } from './RepliesEmpty.types';
import { emptyText, showsHint } from './replies-empty';

/** Why the list is empty, the «/» hint, and a retry after a failed load. */
export function RepliesEmpty({ picker }: RepliesEmptyProps) {
  return (
    <div className="grid gap-1 px-3 py-2">
      <p role="status" className="text-sm text-ink-2">
        {emptyText(picker)}
      </p>
      {showsHint(picker) && <p className="text-xs text-ink-3">{t.savedReplies.slashHint}</p>}
      {picker.failed && (
        <Button
          type="button"
          size="sm"
          variant="secondary"
          className="justify-self-start"
          onClick={picker.retry}
        >
          {t.savedReplies.retry}
        </Button>
      )}
    </div>
  );
}
