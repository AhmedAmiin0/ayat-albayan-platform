// Invented public keys in the forms that age gives them. No private half belongs to them.

/** The kind that every script takes: 1959 signs. */
export const aPublicKey = (sign = 'q'): string => `age1pq1${sign.repeat(1952)}`;

/** The kind of age 1.2 and older. */
export const OLD_KIND = `age1${'q'.repeat(58)}`;
