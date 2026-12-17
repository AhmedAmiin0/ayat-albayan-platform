/**
 * Reads the generated mushaf files (`mushafPagePath`, `MUSHAF_FONT_PATH`): the web reads them
 * from its own host, a phone from the family web host. Resolves the parsed JSON, rejects on a
 * failed read; the caller validates it.
 */
export interface MushafFilesPort {
  json(path: string, signal?: AbortSignal): Promise<unknown>;
}

export interface MushafFontFace {
  family: string;
  /** The woff2 the web loads. */
  path: string;
  /** The same font as TrueType: phone font loaders read no woff2. */
  ttf: string;
}

/** Makes the mushaf font usable for drawing (FontFace on the web, the native loader on a phone). */
export interface MushafFontPort {
  load(face: MushafFontFace): Promise<void>;
}
