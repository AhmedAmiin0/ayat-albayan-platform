/** The keys of one object in an answer. */
export interface Keys {
  keys: string[];
  /** Those of them that may be missing. */
  optional: string[];
  /** Those of them that may be null. */
  nullable: string[];
}

export interface Shape extends Keys {
  path: string;
  closed: boolean;
}
