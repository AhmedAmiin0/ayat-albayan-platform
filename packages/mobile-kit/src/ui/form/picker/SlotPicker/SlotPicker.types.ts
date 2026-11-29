import type { ViewerClock } from '../../../../lib/time/slots/slot-text';
import type { SlotWeek } from '../use-slot-week';
import type { WeekSlotsProps } from '../WeekSlots';

/** The week's slot read (a TanStack query of the caller's slots route). */
export interface SlotsRead {
  data: WeekSlotsProps['slots'] | undefined;
  isError: boolean;
  refetch: () => unknown;
}

export interface SlotPickerProps {
  /** useSlotWeek: the shown week and its ‹ ›. */
  week: SlotWeek;
  slots: SlotsRead;
  /** The student's zone: the small clocks. */
  tz: string;
  /** The viewer's zone and cycle: staff their own, the family the student's clock. */
  viewer: ViewerClock;
  /** starts_at of the picked slot. */
  value: string | null;
  onPick: (startsAt: string) => void;
  /** Only days from this local date (`tz`) on. */
  notBefore?: string;
}
