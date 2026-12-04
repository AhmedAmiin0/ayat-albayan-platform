import { BarList, ChartFigure, t } from '@ab/web-kit';
import type { SourceChartProps } from './SourceChart.types';
import { sourceBars, sourceTable } from './source-chart';

/** Leads by source as bars; money per source is in the table view, ad spend is not counted. */
export function SourceChart({ rows }: SourceChartProps) {
  const bars = sourceBars(rows);
  return (
    <div className="grid grid-cols-1 gap-2">
      <ChartFigure
        title={t.dashboard.bySource}
        summary={t.dashboard.bySourceSummary}
        words={t.dashboard.chartView}
        table={sourceTable(rows)}
      >
        <BarList label={t.dashboard.bySource} rows={bars} empty={t.dashboard.noData} />
      </ChartFigure>
      <p className="text-xs text-pretty text-ink-3">{t.dashboard.adSpendNote}</p>
    </div>
  );
}
