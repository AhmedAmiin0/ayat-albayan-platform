import { toWordKey, type MushafBlock, type MushafPage } from '@ab/shared/mushaf';
import type { AyahBlock, AyahWord, PageSection } from './page-sections.types';

type BlockOf<T extends MushafBlock['t']> = Extract<MushafBlock, { t: T }>;
type Steps = { [T in MushafBlock['t']]: (sections: PageSection[], b: BlockOf<T>) => PageSection[] };

const fresh = (key: string, surah: number | null): PageSection => ({
  key,
  surah,
  basmala: null,
  ayat: [],
});

/** The section being filled; a page that starts inside a surah opens an untitled one. */
function current(sections: PageSection[], key: string): [PageSection[], PageSection] {
  const last = sections.at(-1);
  return last ? [sections.slice(0, -1), last] : [[], fresh(key, null)];
}

const STEPS: Steps = {
  surah: (sections, b) => [...sections, fresh(`${b.s}:1`, b.s)],
  basmala: (sections, b) => {
    const [before, last] = current(sections, 'basmala');
    return [...before, { ...last, basmala: b.text }];
  },
  ayah: (sections, b) => {
    const [before, last] = current(sections, `${b.s}:${b.a}`);
    return [...before, { ...last, ayat: [...last.ayat, b] }];
  },
};

function step<T extends MushafBlock['t']>(sections: PageSection[], b: BlockOf<T>): PageSection[] {
  const run: Steps[T] = STEPS[b.t];
  return run(sections, b);
}

/** The page's blocks grouped into what the page draws: heading, basmala line, verse paragraph. */
export const pageSections = (page: MushafPage): PageSection[] =>
  page.b.reduce<PageSection[]>(step, []);

/** A verse's words with their keys, in reading order. */
export const ayahWords = (ayah: AyahBlock): AyahWord[] =>
  ayah.w.map((text, i) => ({ key: toWordKey(ayah.s, ayah.a, i + 1), text }));
