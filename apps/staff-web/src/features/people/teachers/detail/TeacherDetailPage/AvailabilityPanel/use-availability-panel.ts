import { useQuery } from '@tanstack/react-query';
import { queryStateOf } from '@ab/web-kit';
import { availabilityQuery } from '@/features/people/teachers/api';
import type { AvailabilityPanelProps } from './AvailabilityPanel.types';

export function useAvailabilityPanel({ teacher }: AvailabilityPanelProps) {
  const availability = useQuery(availabilityQuery(teacher.id));
  return {
    teacher,
    rows: availability.data,
    failed: queryStateOf(availability) === 'error',
  };
}
