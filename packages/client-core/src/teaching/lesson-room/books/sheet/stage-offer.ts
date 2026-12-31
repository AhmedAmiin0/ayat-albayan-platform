import type {
  StageNow,
  StageOffer,
  StageToggleInput,
  StageToggleRoom,
} from './stage-toggle.types';

interface Case {
  when: (now: StageNow) => boolean;
  offer: StageOffer | null;
}

/** The first that holds decides: what is on the stage, then the last book, then the mushaf. */
const CASES: readonly Case[] = [
  {
    when: ({ book, opensBooks }) => book !== null && opensBooks,
    offer: { does: 'hide', what: 'book' },
  },
  { when: ({ book }) => book !== null, offer: null },
  { when: ({ quran }) => quran, offer: { does: 'hide', what: 'quran' } },
  {
    when: ({ last, opensBooks }) => last !== null && opensBooks,
    offer: { does: 'show', what: 'book' },
  },
  { when: ({ quranOn }) => quranOn, offer: { does: 'show', what: 'quran' } },
];

/** What the one button does now; null: nothing to hide or show, so no button. */
export const stageOffer = (now: StageNow): StageOffer | null =>
  CASES.find((c) => c.when(now))?.offer ?? null;

/** What the button needs of a kit's room. */
export const toggleInputOf = ({ books, mushaf, access }: StageToggleRoom): StageToggleInput => ({
  books: books.store,
  mushaf: mushaf.mushaf,
  access,
  quranOn: mushaf.canShare,
  onRefused: books.refused.show,
});
