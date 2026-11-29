export interface PayoutsHeadProps {
  month: string;
  onMonth: (month: string) => void;
  hasRows: boolean;
  csv: { pending: boolean; run: () => void };
  ledger: { pending: boolean; run: () => void };
  generate: { pending: boolean; run: () => void };
}
