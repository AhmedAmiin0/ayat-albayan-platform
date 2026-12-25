/** A row of assistant_commission_plan: what a package would earn. */
export interface PlanRow {
  subscription: string;
  type: string;
  rate: number;
  base: number;
  baseCurrency: string;
  amount: number;
  currency: string;
  share: number;
}

export interface PlanInput {
  assistant: string;
  sub: string;
  /** When the student was brought; early 2000 unless given. */
  brought?: string;
  kind?: 'first' | 'renewal';
}

export interface Family {
  by?: string;
  broughtAt?: string;
}

export interface PaidPackage {
  student: string;
  price: number;
  at: string;
  currency?: string;
}
