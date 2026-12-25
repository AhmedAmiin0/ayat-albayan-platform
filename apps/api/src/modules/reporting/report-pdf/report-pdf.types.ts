/** What one run did, in reports. */
export interface RunSummary {
  recovered: number;
  rendered: number;
  failed: number;
  skipped: number;
  held: number;
}

export type Outcome = Exclude<keyof RunSummary, 'recovered'>;
