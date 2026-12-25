export interface Balance {
  used: number;
  remaining: number;
  last: boolean;
  /** Start of the lesson that used the package up. */
  ended: string | null;
  /** Start of the booked lesson that will use it up. */
  projected: string | null;
}
