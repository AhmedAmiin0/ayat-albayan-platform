/** One source line: its place in the mushaf and its space-separated tokens. */
export interface Verse {
  s: number;
  a: number;
  tokens: string[];
}

export interface Opening {
  basmala?: string;
  tokens: string[];
}

/** An ayah ready for a page: `w[i]` is word i + 1 of its key. */
export interface Ayah {
  s: number;
  a: number;
  basmala?: string;
  w: string[];
}
