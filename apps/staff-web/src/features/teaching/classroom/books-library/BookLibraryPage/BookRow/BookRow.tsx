import { Button, FormAlert, StatusChip, Switch, t } from '@ab/web-kit';
import type { BookRowProps } from './BookRow.types';
import { useBookRow } from './use-book-row';

/** One book: what it is, who opens it, its switch and what the admin may do with it. */
export function BookRow(props: BookRowProps) {
  const v = useBookRow(props);
  return (
    <li className="flex flex-col gap-3 rounded-md border border-rule bg-raised p-4 sm:flex-row sm:justify-between">
      <div className="grid min-w-0 gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-body font-semibold text-pretty text-ink">{props.book.title}</h2>
          <StatusChip size="sm" label={v.statusText} {...v.style} />
        </div>
        {v.failed && v.reason && <p className="text-sm text-ink-2">{v.reason}</p>}
        <p className="text-sm text-ink-3">
          <span>{v.pagesText}</span>
          <span aria-hidden="true"> · </span>
          <span>{v.audienceText}</span>
        </p>
        {v.saveFailed && <FormAlert>{t.bookLibrary.saveFailed}</FormAlert>}
      </div>
      <div
        role="group"
        aria-label={v.actionsLabel}
        className="flex flex-wrap items-center gap-2 sm:justify-end"
      >
        <Switch
          checked={props.book.enabled}
          onCheckedChange={v.toggle}
          words={t.bookLibrary.switch}
          label={v.switchLabel}
          disabled={v.busy}
        />
        {v.shareable && (
          <Button type="button" variant="secondary" onClick={v.assign}>
            {t.bookLibrary.actions.assign}
          </Button>
        )}
        <Button type="button" variant="ghost" onClick={v.rename}>
          {t.bookLibrary.actions.rename}
        </Button>
        {v.failed && (
          <Button type="button" variant="secondary" disabled={v.busy} onClick={v.retry}>
            {t.bookLibrary.actions.retry}
          </Button>
        )}
      </div>
    </li>
  );
}
