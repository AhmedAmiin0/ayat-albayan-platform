import type { PartOfDay } from '@ab/schedule';
import type { ChipOption } from '@ab/web-kit/components/ui/form/RadioChips';
import type { SegmentOption } from '@ab/web-kit/components/ui/form/SegmentedControl';

/** ok: free every week; act: needs a pick or busy in a week; bad: the assistant cannot keep it. */
export type RowTone = 'ok' | 'act' | 'bad';

export interface RowStatus {
  text: string;
  tone: RowTone;
}

export interface DayTimeRowProps {
  /** The day's time (courseDays.timeFor): names the row and its parts. */
  label: string;
  /** The day and its time, or the day alone. */
  title: string;
  status: RowStatus;
  open: boolean;
  onOpen: () => void;
  part: PartOfDay;
  /** The four parts, each with how many times it offers. */
  partOptions: SegmentOption<PartOfDay>[];
  onPart: (part: PartOfDay) => void;
  /** The day's radio group name, unique in the form. */
  name: string;
  options: ChipOption<string>[];
  time: string | null;
  onTime: (time: string) => void;
  /** Why some times cannot be picked (the assistant), or null. */
  blockedNote: string | null;
  /** The teacher's and the viewer's clocks when theirs differ from the course zone. */
  clocks: string[];
}
