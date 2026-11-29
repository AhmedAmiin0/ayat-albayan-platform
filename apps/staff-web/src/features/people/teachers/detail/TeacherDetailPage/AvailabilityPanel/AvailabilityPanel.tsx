import { FormAlert, ListSkeleton, t } from '@ab/web-kit';
import { AvailabilityGrid } from '@/features/people/teachers/availability/AvailabilityGrid';
import { gridTz } from '@/features/people/teachers/availability/grid';
import type { AvailabilityPanelProps } from './AvailabilityPanel.types';
import { useAvailabilityPanel } from './use-availability-panel';

/** docs/07 §8: the weekly grid; time off has its own tab (UX-R2-74). */
export function AvailabilityPanel(props: AvailabilityPanelProps) {
  const { teacher, rows, failed } = useAvailabilityPanel(props);
  if (failed) return <FormAlert>{t.common.error}</FormAlert>;
  if (!rows) return <ListSkeleton />;
  return (
    <AvailabilityGrid
      key={teacher.id}
      teacherId={teacher.id}
      tz={gridTz(rows, teacher.tz)}
      rows={rows}
    />
  );
}
