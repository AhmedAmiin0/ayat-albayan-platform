import { describe, expect, it } from 'vitest';
import { handlersOf } from '@/common/infra/domain-events/event-handlers';
import { OutboxTickerTransport } from './event-transport.outbox.adapter';
import { FakeOutboxStore } from './outbox.fake';

// One tick keeps draining while a pass fills its batch, so a big import never holds back the
// lesson and invite events behind it for half an hour.

const NOW = new Date('2026-11-23T08:00:00Z');
const PROBE = { probe_id: '0b6c1d2e-3f40-4a51-8b62-7c8d9e0f1a2b' };

const storeWith = (rows: number): FakeOutboxStore => {
  const store = new FakeOutboxStore(() => NOW);
  for (let i = 0; i < rows; i += 1) store.enqueue({ kind: 'events.probe', payload: PROBE });
  return store;
};

describe('OutboxTickerTransport: one tick, several passes', () => {
  it('repeats its pass until a pass claims fewer rows than the batch', async () => {
    const transport = new OutboxTickerTransport(storeWith(7), { now: () => NOW, batch: 3 });
    transport.start(handlersOf([]));
    await expect(transport.drainOnce()).resolves.toMatchObject({ claimed: 7, done: 7 });
    await transport.stop();
  });

  it('stops at the cap on passes', async () => {
    const opts = { now: () => NOW, batch: 2, maxPasses: 2 };
    const transport = new OutboxTickerTransport(storeWith(9), opts);
    transport.start(handlersOf([]));
    await expect(transport.drainOnce()).resolves.toMatchObject({ claimed: 4 });
    await transport.stop();
  });

  it('stops when the transport stops', async () => {
    const transport = new OutboxTickerTransport(storeWith(6), { now: () => NOW, batch: 2 });
    let seen = 0;
    const stopAfterFirst = () => {
      seen += 1;
      if (seen === 1) void transport.stop();
      return Promise.resolve();
    };
    transport.start(handlersOf([{ 'events.probe': stopAfterFirst }]));
    await expect(transport.drainOnce()).resolves.toMatchObject({ claimed: 2 });
  });
});
