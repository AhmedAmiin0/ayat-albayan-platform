import type { ViewerClock } from '../../../../lib/time/slots/slot-text';

export interface SlotButtonProps {
  startsAt: string;
  /** The student's zone: the small clock under the viewer's time when it differs. */
  tz: string;
  /** The viewer's zone and 12 / 24 h cycle (staff: theirs; the family: the student's clock). */
  viewer: ViewerClock;
  selected: boolean;
  onPick: (startsAt: string) => void;
  /** One of several (radio, the default), a pick among many (checkbox), or a plain button. */
  role?: 'radio' | 'checkbox' | 'button';
}
