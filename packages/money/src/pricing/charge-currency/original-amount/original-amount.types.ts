/** What the family was quoted, in the package's own currency. */
export interface OriginalAmount {
  amount: number;
  currency: string;
}

export interface OriginalInput {
  /** The amount the card charges, in SAR. */
  charged: number;
  /** price_source.converted_from of the package the link pays. */
  converted: unknown;
  /** What the assistant sent when the link was made. */
  asked?: OriginalAmount;
}
