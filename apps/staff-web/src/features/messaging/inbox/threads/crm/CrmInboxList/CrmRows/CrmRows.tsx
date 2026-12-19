import { Button, EmptyState, QueryState, t } from '@ab/web-kit';
import { CrmRow } from './CrmRow';
import type { CrmRowsProps } from './CrmRows.types';
import { useCrmRows } from './use-crm-rows';

/** The chats of one tab, newest first, paged by cursor; rows off screen are never drawn. */
export function CrmRows(props: CrmRowsProps) {
  const v = useCrmRows(props);
  return (
    <QueryState
      query={v.list}
      rows={6}
      isEmpty={v.isEmpty}
      empty={<EmptyState title={t.crm.inbox.empty} />}
    >
      {() => (
        <div className="grid gap-2">
          <ol aria-label={t.crm.inbox.screen.listLabel}>
            {v.rows.map((row) => (
              <CrmRow
                key={row.conversation_id}
                row={row}
                search={props.search}
                serverNow={v.serverNow}
              />
            ))}
          </ol>
          {v.hasMore && (
            <Button variant="ghost" size="sm" disabled={v.loadingMore} onClick={v.more}>
              {t.crm.inbox.screen.loadMore}
            </Button>
          )}
        </div>
      )}
    </QueryState>
  );
}
