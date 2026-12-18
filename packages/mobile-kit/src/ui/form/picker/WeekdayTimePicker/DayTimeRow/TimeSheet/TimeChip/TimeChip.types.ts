import type { ChipView } from '../../../WeekdayTimePicker.types';

export interface TimeChipProps {
  chip: ChipView;
  onPick: (time: string) => void;
}
