import type { AgoraPerson } from '@ab/schedule';
import { oneAtATime } from './one-at-a-time';
import type { Directory, DirectoryOptions } from './people.types';

/** Between two tries when the api does not answer. */
export const RETRY_MS = 3000;

/** Slow: a whole class behind one address shares the route's limit. */
export const LOOK_MS = 120_000;

const wait = (ms: number): Promise<void> => new Promise((done) => void setTimeout(done, ms));

/** The people of the room, asked for again each time someone new is seen (docs/81 §2). */
export function createDirectory({ load, changed, final }: DirectoryOptions): Directory {
  let people: readonly AgoraPerson[] = [];
  let pause = 0;
  let over = false;
  let look: ReturnType<typeof setTimeout> | undefined;

  const heard = (list: readonly AgoraPerson[]) => {
    if (over) return;
    people = list;
    pause = 0;
    clearTimeout(look);
    // poll: a page whose room moved, or whose pass died, while Agora did not close its channel
    look = setTimeout(() => void refresh(), LOOK_MS);
    changed();
  };
  const failed = (error: unknown) => {
    pause = RETRY_MS;
    over ||= final(error);
    void refresh();
  };
  const requests = oneAtATime(async () => {
    await wait(pause);
    if (over) return;
    requests.asks();
    await load().then(heard, failed);
  });
  const refresh = (): Promise<void> => (over ? Promise.resolve() : requests.run());

  const byUid = (uid: number) => people.find((person) => person.uid === uid);
  return {
    byUid,
    byScreen: (uid) => people.find((person) => person.screen_uid === uid),
    byIdentity: (identity) => people.find((person) => person.identity === identity),
    refresh,
    known: async (uid) => {
      if (!byUid(uid)) await refresh();
      return byUid(uid);
    },
    stop: () => {
      over = true;
      clearTimeout(look);
    },
  };
}
