import { HEAD } from './staff-table.helpers';
import type { StaffTableProps } from './StaffTable.types';

/** The one look of the staff tables: a named table with its column heads. */
export function StaffTable({ caption, heads, children }: StaffTableProps) {
  return (
    <table className="w-full border-collapse text-sm">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>
          {heads.map(({ label, hidden }) => (
            <th key={label} scope="col" className={HEAD}>
              {hidden === true ? <span className="sr-only">{label}</span> : label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="[&>tr:last-child>td]:border-b-0">{children}</tbody>
    </table>
  );
}
