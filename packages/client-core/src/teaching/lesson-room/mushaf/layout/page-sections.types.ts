import type { WordKey } from '@ab/shared';
import type { MushafBlock } from '@ab/shared/mushaf';

export type AyahBlock = Extract<MushafBlock, { t: 'ayah' }>;

/**
 * A run of the page as it is drawn: a surah heading (when the surah starts here), its basmala
 * line, then its verses as one justified paragraph.
 */
export interface PageSection {
  key: string;
  surah: number | null;
  basmala: string | null;
  ayat: AyahBlock[];
}

export interface AyahWord {
  key: WordKey;
  text: string;
}
