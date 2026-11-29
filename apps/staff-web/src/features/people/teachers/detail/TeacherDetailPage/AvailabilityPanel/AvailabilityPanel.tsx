import { FormAlert, ListSkeleton, t } from '@ab/web-kit';
import { AvailabilityGrid } from '@/features/people/teachers/availability/AvailabilityGrid';
import { gridTz } from '@/features/people/teachers/availability/grid';
import type { AvailabilityPanelProps } from './AvailabilityPanel.types';
import { useAvailabilityPanel } from './use-availability-panel';

/** docs/07 §8: the weekly grid; time off has its own tab (UX-R2-74). */
export function AvailabilityPanel(props: AvailabilityPanelProps) {
  const { availability, state } = useAvailabilityPanel(props);
  const { teacher } = props;
  if (availability.data) {
    return (
      <AvailabilityGrid
        key={teacher.id}
        teacherId={teacher.id}
        tz={gridTz(availability.data, teacher.tz)}
        rows={availability.data}
      />
    );
  }
  return state === 'error' ? <FormAlert>{t.common.error}</FormAlert> : <ListSkeleton />;
}
