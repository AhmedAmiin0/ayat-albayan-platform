/** What is entered of a payment beside its files. */
export interface PaymentEntry {
  amount: number;
  currency: string;
  /** Left out where it is not asked. */
  method?: string | undefined;
  /** ISO instant; its day in Riyadh is what was picked. */
  paidAt?: string | undefined;
}
