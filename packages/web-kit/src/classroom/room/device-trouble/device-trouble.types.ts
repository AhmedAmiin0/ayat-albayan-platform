/** What the page says of a device in trouble. */
export interface TroubleLine {
  text: string;
  /** How to allow a refused one in this browser. */
  steps: string | null;
}
