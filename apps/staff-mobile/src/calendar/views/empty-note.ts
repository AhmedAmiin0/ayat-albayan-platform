/** The empty note only for a period known to be empty: kept data is the last period's. */
export const emptyNoteOf = (
  empty: boolean,
  p: { emptyNote?: string; updating?: boolean },
): string | null => (empty && p.updating !== true ? (p.emptyNote ?? null) : null);
