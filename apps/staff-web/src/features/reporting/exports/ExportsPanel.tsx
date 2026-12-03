import { apiErrorCode } from '@ab/client-core';
import { useState } from 'react';
import { t } from '@ab/web-kit';
import { currentMonth, MonthSelect } from '@/features/finance/payouts';
import { dayMonthLabel } from '@/features/teaching/schedule';
import { ExportRow } from './ExportRow';
import { useExportRun } from './use-export-run';

export interface ExportsPanelProps {
  /** The dashboard period (Riyadh days): lessons and payments export this range. */
  period: { from: string; to: string };
  /** Payouts month to start from, "YYYY-MM". */
  month: string;
}

const RANGED = [
  { kind: 'lessons' as const, label: t.exports.lessons },
  { kind: 'payments' as const, label: t.exports.payments },
];

const spanOf = (period: ExportsPanelProps['period']) =>
  t.dashboard.weekOf
    .replace('{from}', dayMonthLabel(period.from))
    .replace('{to}', dayMonthLabel(period.to));

/** R-RPT-03: students, lessons, payments and payouts as CSV (UTF-8 with BOM: Arabic in Excel). */
export function ExportsPanel({ period, month: initialMonth }: ExportsPanelProps) {
  const [month, setMonth] = useState(initialMonth);
  const { busy, error, run } = useExportRun();
  const span = spanOf(period);
  const at = { busy, onRun: run };
  return (
    <section aria-labelledby="dash-exports" className="grid gap-1">
      <h2 id="dash-exports" className="font-display text-h4 font-bold text-ink">
        {t.exports.title}
      </h2>
      <p className="text-xs text-pretty text-ink-3">{t.exports.hint}</p>
      <ul>
        <ExportRow
          {...at}
          req={{ kind: 'students' }}
          label={t.exports.students}
          detail={<span className="text-xs text-ink-2">{t.exports.allStudents}</span>}
        />
        {RANGED.map((r) => (
          <ExportRow
            key={r.kind}
            {...at}
            req={{ kind: r.kind, params: period }}
            label={r.label}
            detail={<span className="text-xs text-ink-2">{span}</span>}
          />
        ))}
        <ExportRow
          {...at}
          req={{ kind: 'payouts', params: { month } }}
          label={t.exports.payouts}
          detail={
            // A custom month label because a native month input shows the OS locale.
            <MonthSelect
              label={t.exports.month}
              value={month}
              latest={currentMonth()}
              onChange={setMonth}
            />
          }
        />
      </ul>
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </section>
  );
}
