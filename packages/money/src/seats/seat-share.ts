interface Share {
  priceMinor: number;
  /** The lessons the price is for. */
  all: number;
  part: number;
}

/** The part of a price that belongs to some of its lessons, to the nearest hundredth. */
export const shareOf = ({ priceMinor, all, part }: Share): number =>
  Math.round((priceMinor * part) / all);

/** A wrong count or sum is stopped here: a sum reckoned from it would be paid out. */
export function assertCount(name: string, value: number, least = 0): void {
  if (Number.isInteger(value) && value >= least) return;
  throw new RangeError(`${name} of a seat cannot be ${value}`);
}
