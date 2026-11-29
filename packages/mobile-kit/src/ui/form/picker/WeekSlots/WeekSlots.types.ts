import type { ViewerClock } from '../../../../lib/time/slots/slot-text';

export interface WeekSlotsProps {
  /** The week's slots; a slot with clashes is left out. */
  slots: readonly { starts_at: string; conflicts?: readonly unknown[] }[];
  tz: string;
  viewer: ViewerClock;
  value: string | null;
  onPick: (startsAt: string) => void;
}
