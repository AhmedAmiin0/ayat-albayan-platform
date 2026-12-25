import type { AgoraPerson } from '@ab/schedule';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RoomPresence } from '@ab/web-kit/classroom/room/components/room-types';
import { createDirectory } from '@ab/web-kit/classroom/room/agora/people';
import { createRoster, NAME_WAIT_MS } from '@ab/web-kit/classroom/room/agora/people/roster';
import { aPerson } from '@ab/web-kit/classroom/room/agora/testing/people.builder';

const MINE = 1001;

function open(load: () => Promise<AgoraPerson[]>) {
  const seen: RoomPresence[] = [];
  const changed = vi.fn();
  const directory = createDirectory({ load, changed: () => roster.named(), final: () => false });
  const roster = createRoster({
    directory,
    isMine: (uid) => uid === MINE,
    presence: (e) => seen.push(e),
    changed,
  });
  const names = () => roster.others().map((x) => x.identity);
  return { roster, directory, seen, changed, names };
}

const settle = () => vi.advanceTimersByTimeAsync(0);
const guest = { identity: 'guest-11', role: 'guest' };

describe('who is in an Agora room', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('shows a newcomer once the api named them, and says they joined, then left', async () => {
    const { roster, seen, names } = open(() => Promise.resolve([aPerson(11)]));
    roster.came(11);
    expect(names()).toEqual([]);
    await settle();
    expect(names()).toEqual(['guest-11']);
    expect(roster.senders()).toEqual([guest]);
    roster.left(11);
    expect(names()).toEqual([]);
    expect(seen).toEqual([
      { t: 'joined', who: guest },
      { t: 'left', who: guest },
    ]);
  });

  it('shows an unnamed person after 3 s, without presence until they have a name', async () => {
    let list: AgoraPerson[] = [];
    const { roster, directory, seen, names, changed } = open(() => Promise.resolve(list));
    roster.came(11);
    await vi.advanceTimersByTimeAsync(NAME_WAIT_MS - 1);
    expect(names()).toEqual([]);
    await vi.advanceTimersByTimeAsync(1);
    expect(names()).toEqual(['agora-11']);
    expect(changed).toHaveBeenCalledOnce();
    expect([seen, roster.senders()]).toEqual([[], []]);
    list = [aPerson(11)];
    void directory.refresh();
    await settle();
    expect(names()).toEqual(['guest-11']);
    expect(seen).toEqual([{ t: 'joined', who: guest }]);
  });

  it('keeps the name of a removed person until they are out of the channel', async () => {
    let list = [aPerson(11)];
    const { roster, directory, names, seen } = open(() => Promise.resolve(list));
    roster.came(11);
    await vi.advanceTimersByTimeAsync(NAME_WAIT_MS);
    list = [];
    void directory.refresh();
    await settle();
    expect(names()).toEqual(['guest-11']);
    roster.left(11);
    expect(seen.at(-1)).toEqual({ t: 'left', who: guest });
  });

  it('never shows a second client as a person, mine or another’s', async () => {
    const { roster, names, seen } = open(() => Promise.resolve([aPerson(11)]));
    [11, 1011, MINE].forEach(roster.came);
    await vi.advanceTimersByTimeAsync(NAME_WAIT_MS);
    expect(names()).toEqual(['guest-11']);
    expect(seen).toHaveLength(1);
  });

  it('asks again what a second client shows, each time it shows something', async () => {
    const load = vi.fn(() => Promise.resolve([aPerson(11)]));
    const { roster } = open(load);
    roster.came(11);
    await settle();
    roster.showed(11);
    await settle();
    expect(load).toHaveBeenCalledTimes(1);
    roster.showed(1011);
    expect(roster.isSettled(1011)).toBe(false);
    await settle();
    expect(roster.isSettled(1011)).toBe(true);
    roster.showed(1011);
    expect(roster.isSettled(1011)).toBe(false);
    await settle();
    expect(load).toHaveBeenCalledTimes(3);
  });

  it('shows a screen after 3 s though the api does not answer', async () => {
    const { roster } = open(() => new Promise(() => undefined));
    roster.showed(1011);
    await vi.advanceTimersByTimeAsync(NAME_WAIT_MS);
    expect(roster.isSettled(1011)).toBe(true);
  });
});
