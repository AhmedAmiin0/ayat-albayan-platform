import { useStaffReadable } from '@/features/people/staff/api';
import type { StaffFilePageProps } from './StaffFilePage.types';

export function useStaffFilePage({ id }: StaffFilePageProps) {
  return { id, readable: useStaffReadable() };
}
