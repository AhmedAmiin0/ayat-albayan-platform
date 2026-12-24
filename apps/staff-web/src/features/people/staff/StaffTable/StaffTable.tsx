import type { StaffTableProps } from './StaffTable.types';

const TH = 'border-b border-rule px-3 py-2.5 text-start text-xs font-semibold text-ink-2';

/** The one look of the staff tables: a named table with its column heads. */
export function StaffTable({ caption, heads, children }: StaffTableProps) {
  return (
    <table className="w-full border-collapse text-sm">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>
          {heads.map(({ label, hidden }) => (
            <th key={label} scope="col" className={TH}>
              {hidden === true ? <span className="sr-only">{label}</span> : label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  );
}
