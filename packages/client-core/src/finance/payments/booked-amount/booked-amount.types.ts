export interface SentAmount {
  amount: number;
  currency: string;
}

export interface BookedAmount extends SentAmount {
  /** What the family sent, when it was another currency than the package's. */
  original?: SentAmount | null;
}
