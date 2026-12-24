/** Names of spec files, without their folder. */
export interface AskedSpecs {
  /** Some of their tests are for a phone or for another line: at least one must run. */
  readonly journeys: readonly string[];
  /** The specs of the set itself: every test, at the first try. */
  readonly own: readonly string[];
}
