import type { GroupPlaces } from './seats.types';

export const freePlaces = ({ most, open, held, kept }: GroupPlaces): number =>
  Math.max(0, most - open - held - kept);

/** Open seats the group still needs before it must run; a held seat is not paid yet. */
export const missingSeats = ({ least, open }: GroupPlaces): number => Math.max(0, least - open);
