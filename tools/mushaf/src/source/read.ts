import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { SourceFiles } from './source.types.ts';

export const SOURCE_NAMES = {
  text: 'tanzil-uthmani-1.1.txt',
  font: 'amiri-quran.woff2',
  ttf: 'AmiriQuran-Regular.ttf',
  ofl: 'AmiriQuran-OFL.txt',
  sums: 'SHA256SUMS',
};

export function readSources(dir: string): SourceFiles {
  const read = (name: string): Buffer => readFileSync(join(dir, name));
  return {
    text: read(SOURCE_NAMES.text),
    font: read(SOURCE_NAMES.font),
    ttf: read(SOURCE_NAMES.ttf),
    ofl: read(SOURCE_NAMES.ofl),
    sums: read(SOURCE_NAMES.sums).toString('utf8'),
  };
}
