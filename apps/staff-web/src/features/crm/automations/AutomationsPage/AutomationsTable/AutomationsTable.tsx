import { Link } from '@tanstack/react-router';
import { StatusChip, t } from '@ab/web-kit';
import { STATE_TONE } from '@/features/crm/automations/api';
import type { AutomationsTableProps } from './AutomationsTable.types';

/** One row per automation: its name opens the editor; the state never rests on colour alone. */
export function AutomationsTable({ rows }: AutomationsTableProps) {
  const CELL = 'px-3 py-2 text-start';
  return (
    <div className="overflow-x-auto rounded-md border border-rule">
      <table className="w-full text-sm">
        <thead className="bg-sunk text-xs text-ink-2">
          <tr>
            <th className={CELL}>{t.crm.automations.columns.name}</th>
            <th className={CELL}>{t.crm.automations.columns.state}</th>
            <th className={CELL}>{t.crm.automations.columns.start}</th>
            <th className={CELL}>{t.crm.automations.columns.startsToday}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-rule">
          {rows.map((row) => (
            <tr key={row.id}>
              <td className={CELL}>
                <Link
                  to="/admin/automations/$id"
                  params={{ id: row.id }}
                  className="inline-flex min-h-11 items-center font-medium text-lapis hover:underline"
                >
                  {row.name}
                </Link>
                {row.imported && (
                  <p className="text-2xs text-ink-3">{t.crm.automations.imported}</p>
                )}
              </td>
              <td className={CELL}>
                <StatusChip
                  tone={STATE_TONE[row.state]}
                  label={t.crm.automations.states[row.state]}
                  size="sm"
                />
              </td>
              <td className={CELL}>
                {row.trigger_kind
                  ? t.crm.automations.triggers[row.trigger_kind]
                  : t.crm.automations.neverPublished}
              </td>
              <td className={`${CELL} tabular-nums`}>{row.starts_today}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
