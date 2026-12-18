import type { FilterPill } from '../../../PillButton';

export interface DayTogglesProps {
  /** The picked weekdays, Sunday = 0. */
  value: readonly number[];
  /** The picked weekdays after a tap, ascending. */
  onChange: (days: number[]) => void;
  /** The group's spoken name. */
  label: string;
  /** The plan's days a week: a tap past it is refused and said; none = up to seven. */
  most?: number | null;
  /** Always picked, never toggled: a series repeats on it. */
  locked?: number;
}

export interface DayToggle {
  item: FilterPill<string>;
  selected: boolean;
}
