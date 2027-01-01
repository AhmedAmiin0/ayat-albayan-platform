import { ApiError } from '@ab/web-kit';

/** What becomes of a save: `lost` is booked and its answer never comes; `held` waits. */
type Fate = 'answered' | 'refused' | 'lost' | 'held';

const noAnswer = () => new TypeError('network');

/** Answers saves as told, until told otherwise; `held` ones wait for `answer` or `lose`. */
export function saveAnswers() {
  let fate: Fate = 'answered';
  const held: { answer: () => void; lose: () => void }[] = [];
  const fates: Record<Fate, (book: () => unknown) => unknown> = {
    answered: (book) => book(),
    refused: () => {
      throw new ApiError(400, { code: 'refused' });
    },
    lost: (book) => {
      book();
      throw noAnswer();
    },
    held: (book) => {
      const booked = book();
      return new Promise((resolve, reject) => {
        held.push({ answer: () => resolve(booked), lose: () => reject(noAnswer()) });
      });
    },
  };
  return {
    give: (book: () => unknown) => fates[fate](book),
    next: (told: Fate) => {
      fate = told;
    },
    answer: () => held.splice(0).forEach((save) => save.answer()),
    lose: () => held.splice(0).forEach((save) => save.lose()),
  };
}

/** Books each id once; an answer says whether an earlier send booked it. */
export function onceById<T extends object>() {
  const byId = new Map<string, T>();
  return {
    book: (id: string, make: () => T): T & { replayed: boolean } => {
      const replayed = byId.has(id);
      const booked = byId.get(id) ?? make();
      byId.set(id, booked);
      return { ...booked, replayed };
    },
    all: () => [...byId.values()],
  };
}
