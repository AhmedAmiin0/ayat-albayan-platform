import { useStaffReadable } from '@/features/people/staff/api';
import type { StaffPageProps } from './StaffPage.types';

export function useStaffPage(_props: StaffPageProps) {
  return { readable: useStaffReadable() };
}
