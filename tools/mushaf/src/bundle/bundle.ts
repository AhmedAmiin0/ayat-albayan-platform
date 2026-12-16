import { pageJson, setHash, toPages } from '../pages/index.ts';
import type { SourceFiles } from '../source/index.ts';
import {
  assertPinned,
  parseSums,
  SOURCE_NAMES,
  splitTanzil,
  TANZIL_CREDIT,
} from '../source/index.ts';
import { toAyahs, toVerses } from '../text/index.ts';
import type { MushafBundle } from './bundle.types.ts';
import { noticeFile } from './notice.ts';

export const FONT_FILE = 'amiri-quran.woff2';

function assertSources(src: SourceFiles): void {
  const sums = parseSums(src.sums);
  assertPinned(sums, { name: SOURCE_NAMES.text, bytes: src.text });
  assertPinned(sums, { name: SOURCE_NAMES.font, bytes: src.font });
  assertPinned(sums, { name: SOURCE_NAMES.ofl, bytes: src.ofl });
}

/** The whole set from the pinned sources; nothing is written. */
export function buildBundle(src: SourceFiles): MushafBundle {
  assertSources(src);
  const { lines, notice } = splitTanzil(src.text.toString('utf8'));
  const pages = toPages(toAyahs(toVerses(lines)), TANZIL_CREDIT);
  const bytes = pages.map((page) => Buffer.from(pageJson(page)));
  const files = new Map<string, Buffer>([
    ...bytes.map((b, i): [string, Buffer] => [`${i + 1}.json`, b]),
    [FONT_FILE, src.font],
    ['NOTICE.txt', Buffer.from(noticeFile(notice))],
    ['OFL.txt', src.ofl],
  ]);
  return { set: setHash(bytes, src.font), pages, files };
}
