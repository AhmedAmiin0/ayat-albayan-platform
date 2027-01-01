export interface DayButtonProps {
  cell: { date: string; today: boolean; total: number };
  onDay: (date: string) => void;
}
