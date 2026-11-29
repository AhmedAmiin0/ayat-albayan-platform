import { DataTable } from '@/components/data-table/DataTable';
import { TableBox } from '@/components/data-table/TableBox';
import { Cartouche, EmptyState, PageHead, Pager, t } from '@ab/web-kit';
import { applicantColumns } from '@/features/sales/leads/applicantColumns';
import type { JobApplicantsListProps } from './JobApplicantsList.types';
import { useJobApplicantsList } from './use-job-applicants-list';

/** Job applicants, kept out of the lead funnel (R-LEAD-04); every column sorts and filters. */
export function JobApplicantsList(props: JobApplicantsListProps) {
  const { applicants, data, none, sort, filters, onPage } = useJobApplicantsList(props);
  return (
    <>
      <PageHead>
        <Cartouche>{t.jobApplicants.title}</Cartouche>
        {data && (
          <span className="text-sm text-ink-3 tabular-nums">
            {t.jobApplicants.count.replace('{n}', String(data.total))}
          </span>
        )}
      </PageHead>
      {applicants.isError && <p role="alert">{t.common.error}</p>}
      {applicants.isPending && <p className="text-sm text-ink-3">{t.common.loading}</p>}
      {data && (
        <>
          {none ? (
            <TableBox center>
              <EmptyState title={t.jobApplicants.empty} />
            </TableBox>
          ) : (
            <DataTable
              fill
              stacked
              columns={applicantColumns}
              data={data.items}
              getRowId={(r) => r.id}
              emptyText={t.common.notFound}
              sort={sort}
              filters={filters}
              toolbar={{ total: data.total }}
            />
          )}
          <Pager
            page={props.search.page}
            total={data.total}
            pageSize={data.pageSize}
            onPage={onPage}
          />
        </>
      )}
    </>
  );
}
