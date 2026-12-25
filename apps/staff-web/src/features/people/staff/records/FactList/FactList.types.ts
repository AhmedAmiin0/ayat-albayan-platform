export interface Fact {
  label: string;
  value: string;
  /** A number reads left to right in both languages. */
  ltr?: boolean;
}

export interface FactListProps {
  facts: readonly Fact[];
}
