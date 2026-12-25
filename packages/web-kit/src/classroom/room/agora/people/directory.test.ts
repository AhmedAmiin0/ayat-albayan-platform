import type { AgoraPerson } from '@ab/schedule';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { aPerson } from '@ab/web-kit/classroom/room/agora/testing/people.builder';
import { createDirectory, RETRY_MS } from '@ab/web-kit/classroom/room/agora/people';

/** A people route answered by hand: each `load` call waits for `answer` or `fail`. */
function route() {
  const asked: { answer: (p: AgoraPerson[]) => void; fail: (e: unknown) => void }[] = [];
  const load = vi.fn(
    () => new Promise<AgoraPerson[]>((answer, fail) => void asked.push({ answer, fail })),
  );
  return { load, asked, last: () => asked.at(-1) };
}

function open(final: (error: unknown) => boolean = () => false) {
  const people = route();
  const changed = vi.fn();
  const directory = createDirectory({ load: people.load, changed, final });
  return { ...people, changed, directory };
}

const settle = () => vi.advanceTimersByTimeAsync(0);

describe('the directory of a room', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('finds a person by their uid, their screen uid and their identity', async () => {
    const { directory, last, changed } = open();
    const asked = directory.refresh();
    await settle();
    last()?.answer([aPerson(11), aPerson(12, { role: 'teacher' })]);
    await asked;
    expect(directory.byUid(12)?.identity).toBe('teacher-12');
    expect(directory.byScreen(1011)?.uid).toBe(11);
    expect(directory.byIdentity('guest-11')?.uid).toBe(11);
    expect(directory.byUid(1011)).toBeUndefined();
    expect(changed).toHaveBeenCalledOnce();
  });

  it('asks once for those who ask together, and once more for those who ask meanwhile', async () => {
    const { directory, load, last } = open();
    void directory.refresh();
    await settle();
    void directory.refresh();
    void directory.refresh();
    await settle();
    expect(load).toHaveBeenCalledTimes(1);
    last()?.answer([]);
    await settle();
    expect(load).toHaveBeenCalledTimes(2);
    last()?.answer([]);
    await settle();
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('waits one refresh for an unknown uid, and asks nothing for a known one', async () => {
    const { directory, load, last } = open();
    const found = directory.known(11);
    await settle();
    last()?.answer([aPerson(11)]);
    expect((await found)?.uid).toBe(11);
    expect((await directory.known(11))?.uid).toBe(11);
    expect(load).toHaveBeenCalledTimes(1);

    const stranger = directory.known(99);
    await settle();
    last()?.answer([aPerson(11)]);
    expect(await stranger).toBeUndefined();
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('keeps the old list when the api fails, and asks again by itself every 3 s', async () => {
    const { directory, load, last } = open();
    void directory.refresh();
    await settle();
    last()?.answer([aPerson(11)]);
    await settle();
    void directory.refresh();
    await settle();
    last()?.fail(new Error('down'));
    await settle();
    expect(directory.byUid(11)?.uid).toBe(11);
    void directory.refresh();
    await vi.advanceTimersByTimeAsync(RETRY_MS - 1);
    expect(load).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1);
    expect(load).toHaveBeenCalledTimes(3);
    last()?.answer([aPerson(12)]);
    await settle();
    expect([directory.byUid(11), directory.byUid(12)?.uid]).toEqual([undefined, 12]);
    await vi.advanceTimersByTimeAsync(RETRY_MS * 3);
    expect(load).toHaveBeenCalledTimes(3);
  });

  it('asks no more once the api’s answer is final, or the room was left', async () => {
    const refused = open(() => true);
    const asked = refused.directory.refresh();
    await settle();
    refused.last()?.fail(new Error('room_moved'));
    await asked;
    await vi.advanceTimersByTimeAsync(RETRY_MS * 2);
    await refused.directory.refresh();
    expect(refused.load).toHaveBeenCalledTimes(1);

    const left = open();
    left.directory.stop();
    await left.directory.refresh();
    expect(left.load).not.toHaveBeenCalled();
  });

  it('says nothing of an answer that comes after the room was left', async () => {
    const { directory, last, changed } = open();
    void directory.refresh();
    await settle();
    directory.stop();
    last()?.answer([aPerson(11)]);
    await settle();
    expect(changed).not.toHaveBeenCalled();
  });
});
