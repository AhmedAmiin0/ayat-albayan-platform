/** The instant a rule is read at and the zone whose wall clock it is read in. */
export interface ZonedClock {
  now: Date;
  /** The viewer's or creator's zone keeps the wall clock across a DST change. */
  tz: string;
}
