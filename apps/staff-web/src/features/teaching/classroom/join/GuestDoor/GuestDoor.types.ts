export interface GuestDoorProps {
  /** The refused join; null before the first press and while one is on its way. */
  error: unknown;
  pending: boolean;
  /** A meeting's own words for a refusal: its button never waits. */
  problem?: ((error: unknown) => string) | undefined;
}

/** What the page says around its button. */
export interface Door {
  alert: string | null;
  hint: string | null;
  waits: boolean;
}
