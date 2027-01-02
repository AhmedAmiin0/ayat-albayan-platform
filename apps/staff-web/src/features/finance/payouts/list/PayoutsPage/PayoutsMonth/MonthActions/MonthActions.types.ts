export interface MonthActionsProps {
  month: string;
  onMonth: (month: string) => void;
  /** The month has statements: CSV is on and generate reads «recalculate». */
  hasRows: boolean;
  /** The right the server asks to generate; the empty month names the button only with it. */
  canGenerate: boolean;
  generating: boolean;
  onGenerate: () => void;
}
