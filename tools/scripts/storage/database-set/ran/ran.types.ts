/** Names of spec files, without their folder. */
export interface AskedSpecs {
  /** Every test must run; a second try is allowed, as in ci.yml. */
  readonly journeys: readonly string[];
  /** The specs of the set itself: every test, at the first try. */
  readonly own: readonly string[];
}
