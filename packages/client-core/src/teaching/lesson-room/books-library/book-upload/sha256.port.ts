/**
 * The file's sha256 as lower-case hex: the book's version (each platform has its own digest). A
 * slow digest may report the share hashed so far.
 */
export type Sha256 = (bytes: ArrayBuffer, onProgress?: (done: number) => void) => Promise<string>;
