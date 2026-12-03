import { NuqtaGlyph, t, cn, useViewerTz } from '@ab/web-kit';
import { financeNotes, rateLines } from './finance-notes';
import { amount, currencyLabel } from '@/features/reporting/dashboard/shared/format';
import { footMonths, WHOLE_UNITS, type DashboardResponse } from '@ab/money';

/**
 * The period's four money totals (Plex, not the KPI Amiri: these are data) and the FX notes. The
 * totals are sums of the whole-unit month rows the table shows, so both add up (docs/65 DATA-10).
 * The teacher line is what teachers earned (the margin's cost); what was paid of it sits beneath,
 * so earned and paid are never read as one figure (docs/65 DATA-1).
 */
export function FinanceTotals({ finance }: { finance: DashboardResponse['finance'] }) {
  const tz = useViewerTz();
  const cur = currencyLabel(finance.currency);
  const shown = footMonths(finance.by_month, WHOLE_UNITS);
  const paid = t.dashboard.teacherPaid.replace('{amount}', `${amount(finance.teacher_paid)} ${cur}`);
  const items = [
    { label: t.dashboard.revenue, value: shown.revenue },
    { label: t.dashboard.teacherCost, value: shown.teacher_cost, note: paid },
    { label: t.dashboard.expenses, value: shown.expenses },
    { label: t.dashboard.grossMargin, value: shown.gross_margin },
  ];
  return (
    <div className="grid gap-3">
      {/* 1 column when narrow (a 7-digit amount + currency can't fit 2 across), then 2, then 4. */}
      <dl className="grid grid-cols-1 gap-x-6 gap-y-3 @sm:grid-cols-2 @2xl:grid-cols-4">
        {items.map((i) => (
          <div key={i.label} className="grid min-w-0 gap-0.5">
            <dt className="text-xs text-ink-2">{i.label}</dt>
            <dd className="text-lg font-semibold text-ink">
              <bdi dir="ltr">{amount(i.value)}</bdi> {cur}
            </dd>
            {i.note && <dd className="text-xs text-ink-2">{i.note}</dd>}
          </div>
        ))}
      </dl>
      <ul className="grid gap-1 text-xs text-ink-2">
        {financeNotes(finance, tz).map((n) => (
          <li
            key={n.text}
            className={cn('flex items-center gap-1.5', n.warn && 'font-semibold text-ink')}
          >
            <NuqtaGlyph
              shape={n.warn ? 'hollow' : 'fill'}
              className={cn('size-[9px] shrink-0', n.warn ? 'text-act' : 'text-gold')}
            />
            {n.text}
          </li>
        ))}
        {rateLines(finance).map((line) => (
          <li key={line} className="ps-[15px] tabular-nums text-ink-3">
            <bdi>{line}</bdi>
          </li>
        ))}
      </ul>
    </div>
  );
}
