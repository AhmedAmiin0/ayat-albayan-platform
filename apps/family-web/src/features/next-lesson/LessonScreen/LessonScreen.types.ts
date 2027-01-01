import type { PortalStudent } from '@ab/shared';

export interface Props {
  student: PortalStudent;
  /** A student or an adult reads their own wording. */
  own: boolean;
  /** A guardian answers the next lesson on its card (attend, another time, excuse). */
  answers?: boolean;
}
