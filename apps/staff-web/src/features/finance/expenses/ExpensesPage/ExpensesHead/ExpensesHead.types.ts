export interface ExpensesHeadProps {
  month: string;
  onMonth: (month: string) => void;
  /** The 12-month table is shown instead of the month. */
  year: boolean;
  onToggleYear: () => void;
  csvPending: boolean;
  onCsv: () => void;
  onAdd: () => void;
}
