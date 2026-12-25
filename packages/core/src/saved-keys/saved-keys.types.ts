/** No academy: the app of one academy, with the names its installed phones already use. */
export interface AcademyPlace {
  academy?: string;
}

export interface AcademyPartPlace extends AcademyPlace {
  part: string;
}

/**
 * Today the sign-in is saved under the first part of the server's address. With an academy it
 * names no address, so moving the server signs nobody out.
 */
export type SignInPlace = { address: string } | { academy: string };

/** Any of the three, as the one function behind them reads it. */
export interface AnyPlace extends AcademyPlace {
  part?: string;
  address?: string;
}
