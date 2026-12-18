import { Link } from '@tanstack/react-router';
import { lazyRow } from '@ab/web-kit';
import type { CrmRowProps } from './CrmRow.types';
import { ROW_CLASS } from './crm-row.helpers';
import { RowBody } from './RowBody';
import { useCrmRow } from './use-crm-row';

/**
 * One gated chat. While previewing it opens nothing: today's thread read marks the chat read on
 * the server, and a preview writes nothing.
 */
export function CrmRow(props: CrmRowProps) {
  const v = useCrmRow(props);
  if (v.preview) {
    return (
      <li className={lazyRow}>
        <div aria-label={v.label} className={ROW_CLASS}>
          <RowBody {...v.body} />
        </div>
      </li>
    );
  }
  return (
    <li className={lazyRow}>
      <Link
        {...v.link}
        onClick={v.open}
        aria-label={v.label}
        aria-current={v.active ? 'page' : undefined}
        className={ROW_CLASS}
      >
        <RowBody {...v.body} />
      </Link>
    </li>
  );
}
