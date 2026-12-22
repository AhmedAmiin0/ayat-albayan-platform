import { Button, t } from '@ab/web-kit';
import type { ContactsPagerProps } from './ContactsPager.types';

/** Keyset paging: back walks the cursors seen (cached), next takes the page's cursor. */
export function ContactsPager(props: ContactsPagerProps) {
  return (
    <nav
      aria-label={t.crm.contacts.web.list.pager}
      className="mt-3 flex flex-wrap items-center gap-3"
    >
      <span className="text-sm text-ink-2 tabular-nums">{props.showing}</span>
      <span className="ms-auto flex gap-2">
        <Button variant="secondary" size="sm" disabled={!props.hasPrev} onClick={props.onPrev}>
          {t.common.prevPage}
        </Button>
        <Button variant="secondary" size="sm" disabled={!props.hasNext} onClick={props.onNext}>
          {t.common.nextPage}
        </Button>
      </span>
    </nav>
  );
}
