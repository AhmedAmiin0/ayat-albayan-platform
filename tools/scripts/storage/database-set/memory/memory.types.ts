/** The name docker gives a container → its part of the set and what that may take, in MB. */
export type SetLimits = Readonly<Record<string, { readonly part: string; readonly limit: number }>>;

export interface PartMemory {
  readonly part: string;
  /** The highest sample in MB; 0 when there is none. */
  readonly peak: number;
  readonly limit: number;
}
