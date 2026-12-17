export interface SourceFiles {
  text: Buffer;
  font: Buffer;
  /** The same font as TrueType: phone font loaders read no woff2. */
  ttf: Buffer;
  ofl: Buffer;
  sums: string;
}

export interface TanzilParts {
  lines: string[];
  notice: string;
}

export interface PinnedFile {
  name: string;
  bytes: Uint8Array;
}
