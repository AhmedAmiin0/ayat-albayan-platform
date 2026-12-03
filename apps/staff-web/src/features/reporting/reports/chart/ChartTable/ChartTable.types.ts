import type { ChartPoint, SeriesKey } from '@/features/reporting/reports/chart/chart';

export interface ChartTableProps {
  points: readonly ChartPoint[];
  seriesKey: SeriesKey;
  tz: string;
}
