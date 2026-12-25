import type { ReadySchemeKey } from './ready-schemes.schemas';
import type { SchemeBody } from '../scheme.schemas';

/** A row the academy starts with; `needs` names the bought part it comes with. */
export interface ReadyScheme {
  key: ReadySchemeKey;
  names: { ar: string; en: string };
  needs: 'quran' | null;
  body: SchemeBody;
}
