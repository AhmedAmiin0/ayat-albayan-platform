import { usePermissions } from '@ab/web-kit';

/** The way to them is their files, which only staff.write can change. */
export function useWithoutLine() {
  const { can } = usePermissions();
  return { canAssign: can('staff.write') && can('staff.read') };
}
