export interface AvailableDaysProps {
  days: readonly number[];
  onToggle: (day: number) => void;
}
