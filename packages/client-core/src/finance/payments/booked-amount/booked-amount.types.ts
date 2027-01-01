export interface SentAmount {
  amount: number;
  currency: string;
}

export interface BookedAmount extends SentAmount {
  /** What the family sent, when it was another currency than the package's. */
  original?: SentAmount | null;
}

export interface EarlierTexts {
  bookedEarlier: string;
  bookedEarlierRest: string;
  bookedSame: string;
  bookedSameRest: string;
}

/** Both as the app writes money. */
export interface EarlierPayment {
  amount: string;
  /** What is still owed; undefined until it is read again. */
  rest: string | undefined;
  /** It is the amount that was entered: what is booked may be this very payment. */
  same: boolean;
}
