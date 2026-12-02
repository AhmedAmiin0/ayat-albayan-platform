export interface WeekNavProps {
  /** Saturday of the week shown. */
  week: string;
  /** Saturday of the current week in the viewer's zone. */
  thisWeek: string;
  onWeek: (week: string) => void;
}
