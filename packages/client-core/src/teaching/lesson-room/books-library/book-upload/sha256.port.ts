/** The file's sha256 as lower-case hex: the book's version (each platform has its own digest). */
export type Sha256 = (bytes: ArrayBuffer) => Promise<string>;
