import type { CostFact, ExpenseFact, PaidFact, PaymentFact } from './finance';
import type { UtcRange as Window } from '@ab/time';

/** The card's read: the Riyadh window, and its first and last month ("YYYY-MM") for expenses. */
export interface FinanceCardQuery {
  window: Window;
  first: string;
  last: string;
}

export interface FinanceCardFacts {
  payments: PaymentFact[];
  costs: CostFact[];
  /** What was paid of the same lessons' earned cost. */
  paid: PaidFact[];
  expenses: ExpenseFact[];
  /** Payable lessons with no rate: shown as a warning, never costed. */
  unrated: number;
}
