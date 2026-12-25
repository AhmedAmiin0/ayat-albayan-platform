import type { AgoraPerson } from '@ab/schedule';
import { vi } from 'vitest';
import { createDirectory } from '@ab/web-kit/classroom/room/agora/people';

/** A people route answered by hand: each `load` call waits for `answer` or `fail`. */
function route() {
  const asked: { answer: (p: AgoraPerson[]) => void; fail: (e: unknown) => void }[] = [];
  const load = vi.fn(
    () => new Promise<AgoraPerson[]>((answer, fail) => void asked.push({ answer, fail })),
  );
  return { load, asked, last: () => asked.at(-1) };
}

/** The directory over it. */
export function openDirectory(final: (error: unknown) => boolean = () => false) {
  const people = route();
  const changed = vi.fn();
  const directory = createDirectory({ load: people.load, changed, final });
  return { ...people, changed, directory };
}
