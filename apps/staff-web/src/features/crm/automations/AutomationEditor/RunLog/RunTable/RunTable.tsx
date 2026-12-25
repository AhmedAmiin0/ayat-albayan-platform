import { StatusChip, t } from '@ab/web-kit';
import type { RunTableProps } from './RunTable.types';

/** The log's rows: who, where they are, why a run ended and when it began. */
export function RunTable({ rows }: RunTableProps) {
  const CELL = 'px-3 py-2 text-start';
  return (
    <div className="overflow-x-auto rounded-md border border-rule">
      <table className="w-full text-sm">
        <thead className="bg-sunk text-xs text-ink-2">
          <tr>
            <th className={CELL}>{t.crm.automations.runColumns.contact}</th>
            <th className={CELL}>{t.crm.automations.runColumns.state}</th>
            <th className={CELL}>{t.crm.automations.runColumns.reason}</th>
            <th className={CELL}>{t.crm.automations.runColumns.started}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-rule">
          {rows.map((r) => (
            <tr key={r.id}>
              <td className={CELL}>{r.name}</td>
              <td className={CELL}>
                <StatusChip tone={r.tone} label={r.state} size="sm" />
              </td>
              <td className={CELL}>{r.reason}</td>
              <td className={`${CELL} tabular-nums`}>{r.started}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
