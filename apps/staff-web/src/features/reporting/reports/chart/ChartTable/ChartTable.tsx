import { t } from '@ab/web-kit';
import { gradeWord, seriesLabel, shortDate } from '@/features/reporting/reports/chart/chart-labels';
import type { ChartTableProps } from './ChartTable.types';

/** Every value of the chart, for screen readers. */
export function ChartTable({ points, seriesKey, tz }: ChartTableProps) {
  return (
    <table className="sr-only">
      <caption>{`${t.reports.chart.table}: ${seriesLabel(seriesKey)}`}</caption>
      <tbody>
        {points.map((p) => (
          <tr key={p.id}>
            <th scope="row">{shortDate(p.at, tz)}</th>
            <td>{gradeWord(p.score)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
