export interface PeriodSwitcherProps {
  label: string;
  /** The shown period holds today, so there is no jump-to-today. */
  current: boolean;
  /** false: nothing earlier to show (a slot picker never goes before this week). Default true. */
  canPrev?: boolean;
  prevLabel: string;
  nextLabel: string;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
}
