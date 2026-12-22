import { t } from '@ab/web-kit';
import { MapLine } from './MapLine';
import type { MapTableProps } from './MapTable.types';

/**
 * The board's table: column, sample, the platform field and what happens to the column. Below
 * 640px only the column and the field keep their own cells, so the field picker stays readable.
 */
export function MapTable({ rows, targets }: MapTableProps) {
  const C = t.crm.contacts.web.import.columns;
  const TH = 'px-3 py-2 text-start text-xs font-semibold text-ink-2';
  const WIDE = 'max-sm:hidden';
  return (
    <table className="w-full border-collapse rounded-md border border-rule text-sm">
      <thead className="bg-sunk">
        <tr>
          <th scope="col" className={TH}>
            {C.column}
          </th>
          <th scope="col" className={`${TH} ${WIDE}`}>
            {C.sample}
          </th>
          <th scope="col" className={TH}>
            {C.target}
          </th>
          <th scope="col" className={`${TH} ${WIDE}`}>
            {C.status}
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <MapLine key={row.key} row={row} targets={targets} />
        ))}
      </tbody>
    </table>
  );
}
