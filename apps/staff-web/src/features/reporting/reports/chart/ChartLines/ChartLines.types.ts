import type { ChartPoint } from '@/features/reporting/reports/chart/chart';

export interface ChartLinesProps {
  /** Each unbroken run of graded points (a gap breaks the line). */
  runs: readonly ChartPoint[][];
}
