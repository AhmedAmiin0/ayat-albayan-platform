/** One package's prices as typed: SAR text by lesson length. */
export interface DraftThree {
  30: string;
  45: string;
  60: string;
}

/** The editable copy of a price table: only the SAR prices; counts stay the source's. */
export interface PriceDraftData {
  tiers: { base: DraftThree }[];
  weekly: { base: DraftThree & { 90: string } };
  monthly: { base: DraftThree };
}

export interface PriceDraft {
  data: PriceDraftData;
  note: string;
}

/** An issue in the shape the route forms place under a field (`''` is the form line). */
export interface DraftIssue {
  path: string;
  message: 'price_invalid' | 'unchanged';
}
