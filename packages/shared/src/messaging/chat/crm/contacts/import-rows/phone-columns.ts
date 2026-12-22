/** Two or more columns mapped to the phone: only the first filled number of each row is kept. */
export const manyPhoneColumns = (kinds: readonly string[]): boolean =>
  kinds.filter((kind) => kind === 'phone').length > 1;
