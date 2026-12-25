import { Button, QueryState, t } from '@ab/web-kit';
import { TableBox } from '@/components/data-table/TableBox';
import type { PeopleTableProps } from './PeopleTable.types';
import { PersonRow } from './PersonRow';
import { usePeopleTable } from './use-people-table';

/** The report's one table: each person, its outcome and reason, and the way to its chat. */
export function PeopleTable(props: PeopleTableProps) {
  const v = usePeopleTable(props);
  return (
    <QueryState query={v.people} rows={6} errorText={t.crm.campaigns.errors.load}>
      {() => (
        <>
          <TableBox className="overflow-x-auto">
            <table className="w-full min-w-2xl border-collapse text-sm">
              <caption className="sr-only">{t.crm.campaigns.report.people}</caption>
              <thead className="bg-sunk">
                <tr>
                  {v.heads.map((h) => (
                    <th
                      key={h}
                      scope="col"
                      className="px-3 py-2.5 text-start text-xs font-semibold text-ink-2"
                    >
                      {h}
                    </th>
                  ))}
                  <th
                    scope="col"
                    className="px-3 py-2.5 text-start text-xs font-semibold text-ink-2"
                  >
                    <span className="sr-only">{t.common.actions}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {v.rows.map(({ id, ...r }) => (
                  <PersonRow key={id} {...r} />
                ))}
              </tbody>
            </table>
          </TableBox>
          {v.people.hasNextPage && (
            <Button variant="secondary" onClick={v.more}>
              {t.crm.campaigns.loadMore}
            </Button>
          )}
        </>
      )}
    </QueryState>
  );
}
