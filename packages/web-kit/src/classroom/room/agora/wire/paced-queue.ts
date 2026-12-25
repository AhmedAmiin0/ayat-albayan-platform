import { nextLetter, outdates } from './letter-order';
import { createBudget } from './pace-budget';
import type { OutLetter, PacedQueue, PaceOptions } from './wire.types';

interface Waiting extends OutLetter {
  /** Packets not yet sent through. */
  left: number;
  sent: () => void;
  failed: (error: unknown) => void;
}

/** Sends at the channel's pace, the most urgent letter first. */
export function createPacedQueue({ send, clock, writers }: PaceOptions): PacedQueue {
  let letters: Waiting[] = [];
  const budget = createBudget(clock.now, writers);
  let cancel: (() => void) | null = null;
  let closed = false;

  const spend = (letter: Waiting, packet: Uint8Array) => {
    letter.packets = letter.packets.slice(1);
    if (letter.packets.length === 0) letters = letters.filter((x) => x !== letter);
    budget.spend(packet.length);
    const through = () => {
      letter.left -= 1;
      if (letter.left === 0) letter.sent();
    };
    send(packet).then(through, letter.failed);
  };

  const pump = () => {
    cancel?.();
    cancel = null;
    for (let letter = nextLetter(letters); letter; letter = nextLetter(letters)) {
      const [packet = new Uint8Array()] = letter.packets;
      const wait = budget.waitFor(packet.length);
      if (wait > 0) {
        cancel = clock.later(pump, wait);
        return;
      }
      spend(letter, packet);
    }
  };

  const enqueue = (letter: OutLetter): Promise<void> =>
    new Promise((sent, failed) => {
      const old = letters.filter((x) => outdates(letter, x));
      old.forEach((x) => x.sent());
      letters = letters.filter((x) => !old.includes(x));
      letters.push({ ...letter, left: letter.packets.length, sent, failed });
    });

  return {
    push: async (letter) => {
      if (closed) throw new Error('room_closed');
      const done = enqueue(letter);
      pump();
      await done;
    },
    stop: () => {
      closed = true;
      cancel?.();
      letters.splice(0).forEach(({ failed }) => failed(new Error('room_closed')));
    },
  };
}
