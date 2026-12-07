import { footLine, WHOLE_UNITS, type SourceRow } from '@ab/money';
import { t, type ChartTableData } from '@ab/web-kit';
import { amount, percent } from '@/features/reporting/dashboard/shared/format';

const sourceLabel = (s: SourceRow['source']) =>
  s === 'unknown' ? t.dashboard.unknownSource : t.enums.leadSource[s];

const conversion = (r: SourceRow) => (r.leads > 0 ? r.converted / r.leads : null);

const convertedOf = (r: SourceRow) =>
  t.dashboard.convertedOf
    .replace('{converted}', String(r.converted))
    .replace('{leads}', String(r.leads));

const byLeads = (a: SourceRow, b: SourceRow) => b.leads - a.leads;

/** R-RPT-02 attribution (issue E4): one bar per source, most leads first, and who subscribed. */
export function sourceBars(rows: readonly SourceRow[]) {
  return [...rows].sort(byLeads).map((r) => ({
    key: r.source,
    label: sourceLabel(r.source),
    value: r.leads,
    valueLabel: convertedOf(r),
  }));
}

const COLUMNS = [
  t.guardians.source,
  t.dashboard.leads,
  t.dashboard.converted,
  t.dashboard.conversion,
  t.dashboard.revenue,
  t.dashboard.teacherCost,
  t.dashboard.grossMargin,
];

/** Every source figure in whole units, the margin taken from the shown amounts (DATA-10). */
export function sourceTable(rows: readonly SourceRow[]): ChartTableData {
  const shown = rows.map((r) => footLine(r, WHOLE_UNITS));
  return {
    columns: COLUMNS,
    rows: shown.map((r) => ({
      key: r.source,
      cells: [
        sourceLabel(r.source),
        String(r.leads),
        String(r.converted),
        percent(conversion(r)),
        amount(r.revenue),
        amount(r.teacher_cost),
        amount(r.gross_margin),
      ],
    })),
  };
}
