import * as library from 'bullmq';
import { Logger } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BullmqTicketLane } from '@/common/jobs/work/bullmq/store/bullmq-tickets.lane';
import {
  events,
  freshLibrary,
  links,
  made,
  queue,
  worker,
} from '@/common/jobs/work/bullmq/store/testing/library.fake';

vi.mock(
  'bullmq',
  async () => (await import('@/common/jobs/work/bullmq/store/testing/library.fake')).bullmq,
);
vi.mock(
  '@/common/jobs/work/bullmq/store/queue-store.connect',
  async () => (await import('@/common/jobs/work/bullmq/store/testing/library.fake')).connect,
);

const warn = vi.spyOn(Logger.prototype, 'warn');
const opened = () =>
  new BullmqTicketLane(
    { lane: 'paper', atOnce: 3, onTicket: () => Promise.resolve() },
    { url: 'redis://x' },
    library,
  );

beforeEach(() => {
  freshLibrary();
  warn.mockReset().mockReturnValue(undefined);
});

describe('BullmqTicketLane: taking', () => {
  it('as many at once as this process may, and a ticket whose taker died is not handed out again', () => {
    opened();
    expect(made.queue).toHaveBeenLastCalledWith('paper', {
      connection: links.offers,
      prefix: 'ab:work:6',
      skipVersionCheck: true,
    });
    expect(made.worker).toHaveBeenLastCalledWith('paper', expect.any(Function), {
      connection: links.takes,
      prefix: 'ab:work:6',
      concurrency: 3,
      maxStalledCount: 0,
      autorun: false,
    });
  });

  it('on hold it asks for no ticket, without waiting for the one in hand; then it goes on', () => {
    const lane = opened();
    lane.hold(false);
    lane.hold(true);
    expect(worker.pause).toHaveBeenCalledWith(true);
    expect(worker.resume).not.toHaveBeenCalled();
    lane.hold(false);
    expect(worker.pause).toHaveBeenCalledTimes(1);
    expect(worker.resume).toHaveBeenCalledTimes(1);
  });

  it('just made it takes nothing until it is first let go, and is started once', () => {
    const lane = opened();
    lane.hold(true);
    expect(worker.run).not.toHaveBeenCalled();
    expect(worker.pause).not.toHaveBeenCalled();
    lane.hold(false);
    lane.hold(false);
    expect(worker.run).toHaveBeenCalledTimes(1);
  });

  it('a start that the store refuses is told and ends no process', async () => {
    worker.run.mockRejectedValue(new Error('READONLY'));
    opened().hold(false);
    await vi.waitFor(() => expect(warn).toHaveBeenCalledWith('READONLY'));
  });

  it.each([
    ['refuses to say what is next', () => events.emit('error', new Error('READONLY'))],
    ['refuses to end a ticket', () => events.emit('failed', undefined, new Error('READONLY'))],
  ])('a store that %s is told once and rested until the next round', (_, refuse) => {
    opened().hold(false);
    refuse();
    refuse();
    expect(warn.mock.calls).toEqual([['READONLY']]);
    expect(worker.pause).toHaveBeenCalledWith(true);
    events.emit('completed');
    refuse();
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it('a store that refuses the hold itself, or drops a connection, ends no process', () => {
    const refusal = Promise.reject(new Error('READONLY'));
    const heard = vi.spyOn(refusal, 'catch');
    worker.pause.mockReturnValue(refusal);
    const lane = opened();
    lane.hold(false);
    lane.hold(true);
    expect(heard).toHaveBeenCalledTimes(1);
    expect(queue.on).toHaveBeenCalledWith('error', expect.any(Function));
  });

  it('a store that is away is told where it connects, and the worker keeps waiting for it', () => {
    opened();
    links.takes.status = 'reconnecting';
    events.emit('error', new Error('ECONNREFUSED'));
    expect(warn).not.toHaveBeenCalled();
    expect(worker.pause).not.toHaveBeenCalled();
  });
});
