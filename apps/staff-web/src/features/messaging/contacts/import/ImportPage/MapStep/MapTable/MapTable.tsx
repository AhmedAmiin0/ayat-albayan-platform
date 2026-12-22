import { Select, t } from '@ab/web-kit';
import type { MapTableProps } from './MapTable.types';

/** The board's table: column, sample, the platform field and what happens to the column. */
export function MapTable({ rows, targets }: MapTableProps) {
  const TH = 'px-3 py-2 text-start text-xs font-semibold text-ink-2';
  const TD = 'border-t border-rule px-3 py-2 align-middle';
  return (
    <table className="w-full border-collapse rounded-md border border-rule text-sm">
      <thead className="bg-sunk">
        <tr>
          <th scope="col" className={TH}>
            {t.crm.contacts.web.import.columns.column}
          </th>
          <th scope="col" className={TH}>
            {t.crm.contacts.web.import.columns.sample}
          </th>
          <th scope="col" className={TH}>
            {t.crm.contacts.web.import.columns.target}
          </th>
          <th scope="col" className={TH}>
            {t.crm.contacts.web.import.columns.status}
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.key}>
            <td dir="auto" className={TD}>
              {row.column}
            </td>
            <td dir="auto" className={`${TD} text-ink-2`}>
              {row.sample}
            </td>
            <td className={TD}>
              <Select
                aria-label={row.label}
                value={row.value}
                onChange={(e) => row.pick(e.target.value)}
              >
                {targets.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            </td>
            <td className={`${TD} text-xs text-ink-2`}>{row.status}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
