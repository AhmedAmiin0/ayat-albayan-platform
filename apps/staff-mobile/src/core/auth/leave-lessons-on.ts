import type { Can } from '@ab/mobile-kit';
import { hrPartOn, type HrSwitches } from '@ab/settings';
import { canOpen } from './route-permissions';

/**
 * The part is on and this person decides lessons; else nothing is asked and no row is shown.
 * Kept in core: the menu asks it too, and must not load the whole teaching feature for it.
 */
export const leaveLessonsOn = (config: HrSwitches, can: Can): boolean =>
  hrPartOn(config, 'leave_lessons') && canOpen(can, 'leaveLessons');
