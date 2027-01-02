import { usePermissions } from '@ab/web-kit';
import { useHrPartOn } from './use-hr-part-on';

/** Whether the list and a file open here: the part works and one of its two rights is held. */
export function useStaffReadable(): boolean {
  const on = useHrPartOn('staff_file');
  const { can } = usePermissions();
  return on && (can('staff.read') || can('staff.papers'));
}
