import type { AgoraPerson } from '@ab/schedule';
import type { RoomSender } from '@ab/web-kit/classroom/room/components/room-types';
import { inTime } from '@ab/web-kit/classroom/room/engine';
import type { Roster, RosterOptions } from './roster.types';

/** A person without a name yet is held back so long, then shown as a guest. */
export const NAME_WAIT_MS = 3000;

interface Arrival {
  /** Kept once known: a removed person leaves the api's list before they leave the channel. */
  person: AgoraPerson | null;
  late: boolean;
  timer: ReturnType<typeof setTimeout>;
}

const senderOf = ({ identity, role }: AgoraPerson): RoomSender => ({ identity, role });

export function createRoster({ directory, isMine, presence, changed }: RosterOptions): Roster {
  const here = new Map<number, Arrival>();
  const settled = new Set<number>();

  const name = (arrival: Arrival, uid: number) => {
    const person = directory.byUid(uid) ?? null;
    if (person && !arrival.person) presence({ t: 'joined', who: senderOf(person) });
    arrival.person = person ?? arrival.person;
  };
  const isShown = ([uid, { person, late }]: [number, Arrival]): boolean =>
    person !== null || (late && !directory.byScreen(uid) && !isMine(uid));

  return {
    came: (uid) => {
      if (here.has(uid) || isMine(uid)) return;
      const arrival: Arrival = {
        person: null,
        late: false,
        timer: setTimeout(() => {
          arrival.late = true;
          changed();
        }, NAME_WAIT_MS),
      };
      here.set(uid, arrival);
      name(arrival, uid);
      if (!arrival.person) void directory.refresh();
    },
    left: (uid) => {
      const gone = here.get(uid);
      here.delete(uid);
      settled.delete(uid);
      clearTimeout(gone?.timer);
      if (gone?.person) presence({ t: 'left', who: senderOf(gone.person) });
    },
    showed: (uid) => {
      if (directory.byUid(uid)) return;
      settled.delete(uid);
      const asked = inTime(directory.refresh(), NAME_WAIT_MS).catch(() => undefined);
      void asked.then(() => settled.add(uid)).then(changed);
    },
    named: () => here.forEach(name),
    others: () =>
      [...here].filter(isShown).map(([uid, { person }]) => ({
        uid,
        person,
        identity: person?.identity ?? `agora-${uid}`,
      })),
    isSettled: (uid) => settled.has(uid),
    senders: () => [...here.values()].flatMap(({ person }) => (person ? [senderOf(person)] : [])),
    stop: () => here.forEach(({ timer }) => clearTimeout(timer)),
  };
}
