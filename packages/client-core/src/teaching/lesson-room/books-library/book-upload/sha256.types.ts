/** The running hash (h) and the reused message schedule (w) of one SHA-256 digest. */
export interface Sha256State {
  h: Uint32Array;
  w: Uint32Array;
}

export interface ChunkedHashOptions {
  /** Gives the event loop back between chunks (a zero timeout by default). */
  pause?: () => Promise<void>;
  /** The share of the file hashed so far, 0 to 1. */
  onProgress?: (done: number) => void;
}
