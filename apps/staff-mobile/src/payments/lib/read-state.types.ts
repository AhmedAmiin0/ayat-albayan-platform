/** What the last read of the balance came to: only `current` figures can take a new payment. */
export type ReadState = 'current' | 'failed' | 'offline' | 'reading';
