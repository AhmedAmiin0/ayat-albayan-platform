import { usePermissions } from '@ab/web-kit';
import { useLeaveLessonsOn } from './use-leave-lessons-on';

/** Whether this person decides about the lessons in a leave; a teacher only reads the count. */
export function useMayDecide(): boolean {
  const on = useLeaveLessonsOn();
  const { can } = usePermissions();
  return on && can('lessons.write');
}
