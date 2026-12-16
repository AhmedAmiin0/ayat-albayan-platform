// The smallest TrueType cmap reader the coverage check needs (OpenType spec, «cmap» format 4, the
// Unicode BMP table Amiri Quran carries); a font library would be a dependency for one question.
type Lookup = (codePoint: number) => boolean;

const TABLE_RECORD = 16;
const ENCODING_RECORD = 8;
const FORMAT = 4;

function tableOffset(font: Buffer, tag: string): number {
  const count = font.readUInt16BE(4);
  const records = Array.from({ length: count }, (_, i) => 12 + i * TABLE_RECORD);
  const record = records.find((at) => font.toString('latin1', at, at + 4) === tag);
  if (record === undefined) throw new Error(`the font has no ${tag} table`);
  return font.readUInt32BE(record + 8);
}

function format4(font: Buffer, at: number): Lookup {
  const segX2 = font.readUInt16BE(at + 6);
  const u16 = (base: number, seg: number): number => font.readUInt16BE(base + seg * 2);
  const [ends, starts, deltas, ranges] = [14, 16 + segX2, 16 + segX2 * 2, 16 + segX2 * 3];
  const glyph = (cp: number, seg: number): number => {
    const range = u16(at + ranges, seg);
    if (range === 0) return (cp + u16(at + deltas, seg)) & 0xffff;
    const raw = font.readUInt16BE(at + ranges + seg * 2 + range + (cp - u16(at + starts, seg)) * 2);
    return raw === 0 ? 0 : (raw + u16(at + deltas, seg)) & 0xffff;
  };
  const segments = Array.from({ length: segX2 / 2 }, (_, seg) => seg);
  return (cp) =>
    segments.some(
      (seg) => cp >= u16(at + starts, seg) && cp <= u16(at + ends, seg) && glyph(cp, seg) !== 0,
    );
}

/** Whether the font maps a code point to a glyph, from its Unicode (format 4) cmap subtable. */
export function glyphLookup(font: Buffer): Lookup {
  const cmap = tableOffset(font, 'cmap');
  const subtables = Array.from(
    { length: font.readUInt16BE(cmap + 2) },
    (_, i) => cmap + font.readUInt32BE(cmap + 4 + i * ENCODING_RECORD + 4),
  );
  const at = subtables.find((offset) => font.readUInt16BE(offset) === FORMAT);
  if (at === undefined) throw new Error('the font has no format 4 cmap');
  return format4(font, at);
}
