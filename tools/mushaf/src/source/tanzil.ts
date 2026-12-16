import type { TanzilParts } from './source.types.ts';

const NOTICE_START = '# PLEASE DO NOT REMOVE';

/** The notice's line, carried by every page file as Tanzil's terms ask of derived files. */
export const TANZIL_CREDIT =
  'Tanzil Quran Text (Uthmani, Version 1.1), Copyright (C) 2007-2026 Tanzil Project, ' +
  'CC BY 3.0, tanzil.net';

/** The ayah lines (one per ayah, in mushaf order) and the publisher's notice after them. */
export function splitTanzil(text: string): TanzilParts {
  const at = text.indexOf(NOTICE_START);
  if (at < 0) throw new Error('the Tanzil notice is missing from the text file');
  return {
    lines: text.slice(0, at).trimEnd().split('\n'),
    notice: `${text.slice(at).trimEnd()}\n`,
  };
}
