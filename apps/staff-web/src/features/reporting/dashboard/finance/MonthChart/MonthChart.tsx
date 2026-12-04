import { ChartFigure, ColumnChart, t } from '@ab/web-kit';
import type { MonthChartProps } from './MonthChart.types';
import { monthFigure } from './month-chart';

/** R-RPT-02 money by month: columns per measure and month, the same numbers as a table. */
export function MonthChart({ months, currency }: MonthChartProps) {
  const figure = monthFigure(months);
  const title = `${t.dashboard.byMonth} (${currency})`;
  const summary = t.dashboard.byMonthSummary.replace('{currency}', currency);
  return (
    <ChartFigure title={title} summary={summary} words={t.dashboard.chartView} table={figure.table}>
      <ColumnChart
        label={title}
        months={figure.months}
        series={figure.series}
        line={figure.line}
      />
    </ChartFigure>
  );
}
