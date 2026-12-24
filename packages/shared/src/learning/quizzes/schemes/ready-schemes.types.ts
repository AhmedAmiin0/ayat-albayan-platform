import type { SchemeBody } from './scheme.schemas';

export type ReadySchemeKey =
  | 'basic'
  | 'quran_basic'
  | 'quran_tajweed'
  | 'quran_four_places'
  | 'quran_young';

/** A row the academy starts with; `needs` names the bought part it comes with. */
export interface ReadyScheme {
  key: ReadySchemeKey;
  names: { ar: string; en: string };
  needs: 'quran' | null;
  body: SchemeBody;
}
