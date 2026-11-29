export interface EquivalentFormat {
  amount: (amount: number) => string;
  currency: (currency: string) => string;
}

export type EquivalentSlots = Record<
  'original' | 'originalCurrency' | 'amount' | 'currency',
  string
>;

export interface MessageTexts {
  plain: string;
  converted: string;
}
