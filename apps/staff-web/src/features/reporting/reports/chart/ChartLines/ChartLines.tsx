import { polylinePoints } from '@/features/reporting/reports/chart/chart';
import type { ChartLinesProps } from './ChartLines.types';

export function ChartLines({ runs }: ChartLinesProps) {
  return (
    <svg
      aria-hidden="true"
      className="absolute inset-0 size-full overflow-visible rtl:-scale-x-100"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
    >
      {runs.map((run) => (
        <polyline
          key={run[0]?.id}
          points={polylinePoints(run)}
          fill="none"
          stroke="var(--lapis)"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
}
