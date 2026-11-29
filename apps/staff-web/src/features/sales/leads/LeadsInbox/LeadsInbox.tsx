import { Cartouche, PageHead, Pager, Toast, t, cn, ListSkeleton } from '@ab/web-kit';
import { AssignUnassignedButton } from '@/features/sales/leads/list/AssignUnassignedButton';
import { LeadList } from '@/features/sales/leads/list/LeadList';
import { LeadStatusTabs } from '@/features/sales/leads/list/LeadStatusTabs';
import { LeadsToolbar } from '@/features/sales/leads/list/LeadsToolbar';
import { TableBox } from '@/components/data-table/TableBox';
import type { LeadsInboxProps } from './LeadsInbox.types';
import { useLeadsInbox } from './use-leads-inbox';

/**
 * Admin lead inbox (R-LEAD-01/02, docs/07 §9): cartouche + total, search and source filter, the
 * status fihris beside the rows, one-click reclassify with an inline confirm (R-LEAD-04).
 */
export function LeadsInbox(props: LeadsInboxProps) {
  const { search } = props;
  const { leads, count, notice, confirmId, setConfirmId, reclassifying, filter, total, ...on } =
    useLeadsInbox(props);
  return (
    <>
      <PageHead>
        <Cartouche>{t.leads.title}</Cartouche>
        <AssignUnassignedButton />
        {count && <span className="text-sm text-ink-3 tabular-nums">{count}</span>}
      </PageHead>
      <LeadsToolbar search={search} onFilter={filter} total={total} />
      <div className="grid flex-auto gap-[22px] shell:h-0 shell:min-h-[420px] shell:grid-cols-[196px_minmax(0,1fr)] shell:grid-rows-[minmax(0,1fr)]">
        <LeadStatusTabs value={search.status} onChange={on.onStatus} />
        <div
          className={cn(
            'flex min-w-0 flex-col transition-opacity duration-[120ms] shell:min-h-0',
            leads.isPlaceholderData && 'opacity-60',
          )}
          aria-busy={leads.isPlaceholderData || undefined}
        >
          {leads.isError && <p role="alert">{t.common.error}</p>}
          {leads.isPending && <ListSkeleton rows={6} />}
          {leads.data && (
            <>
              <TableBox center={leads.data.items.length === 0}>
                <LeadList
                  leads={leads.data.items}
                  confirmId={confirmId}
                  busy={reclassifying}
                  onConfirm={setConfirmId}
                  onMove={on.onMove}
                />
              </TableBox>
              <Pager
                page={search.page}
                total={leads.data.total}
                pageSize={leads.data.pageSize}
                onPage={on.onPage}
              />
            </>
          )}
        </div>
      </div>
      {notice && <Toast {...notice} onDismiss={on.onDismiss} />}
    </>
  );
}
