import type { Can } from '@ab/mobile-kit';
import { hrPartOn, type HrSwitches } from '@ab/settings';
import { canOpen } from '@/core/auth/route-permissions';

/** The part is on and this person decides lessons; else nothing is asked and no row is shown. */
export const leaveLessonsOn = (config: HrSwitches, can: Can): boolean =>
  hrPartOn(config, 'leave_lessons') && canOpen(can, 'leaveLessons');
