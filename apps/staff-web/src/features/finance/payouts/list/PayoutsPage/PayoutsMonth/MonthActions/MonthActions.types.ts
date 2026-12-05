export interface MonthActionsProps {
  month: string;
  onMonth: (month: string) => void;
  /** The month has statements: CSV is on and generate reads «recalculate». */
  hasRows: boolean;
  generating: boolean;
  onGenerate: () => void;
}
