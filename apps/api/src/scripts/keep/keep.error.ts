/** A refusal in our own words: its text is printed, so never a value, an address or a key. */
export class KeepError extends Error {}

export const unexpected = (place: string): KeepError =>
  new KeepError(`${place} came back in an unexpected shape`);
