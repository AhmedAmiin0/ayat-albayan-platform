import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LOOK_MS } from '@ab/web-kit/classroom/room/agora/people';
import { openDirectory as open } from '@ab/web-kit/classroom/room/agora/testing/directory.fixture';
import { aPerson } from '@ab/web-kit/classroom/room/agora/testing/people.builder';

const settle = () => vi.advanceTimersByTimeAsync(0);

describe('the directory, when nobody comes or goes', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('looks again every two minutes: a room that moved may never close its channel here', async () => {
    const { directory, load, last } = open((error) => error instanceof TypeError);
    void directory.refresh();
    await settle();
    last()?.answer([aPerson(11)]);
    await vi.advanceTimersByTimeAsync(LOOK_MS - 1);
    expect(load).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(2);
    expect(load).toHaveBeenCalledTimes(2);
    last()?.fail(new TypeError('room_moved'));
    await vi.advanceTimersByTimeAsync(LOOK_MS * 2);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('counts them from the last answer, and stops with the room', async () => {
    const { directory, load, last } = open();
    void directory.refresh();
    await settle();
    last()?.answer([]);
    await vi.advanceTimersByTimeAsync(LOOK_MS / 2);
    void directory.refresh();
    await settle();
    last()?.answer([]);
    await vi.advanceTimersByTimeAsync(LOOK_MS / 2);
    expect(load).toHaveBeenCalledTimes(2);
    directory.stop();
    await vi.advanceTimersByTimeAsync(LOOK_MS * 2);
    expect(load).toHaveBeenCalledTimes(2);
  });
});
