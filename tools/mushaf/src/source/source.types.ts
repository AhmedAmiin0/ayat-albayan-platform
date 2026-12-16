export interface SourceFiles {
  text: Buffer;
  font: Buffer;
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
