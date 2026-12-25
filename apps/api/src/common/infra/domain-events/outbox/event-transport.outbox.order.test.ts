import { describe, expect, it } from 'vitest';
import { handlersOf } from '@/common/infra/domain-events/event-handlers';
import { OutboxTickerTransport } from './event-transport.outbox.adapter';
import { FakeOutboxStore } from './outbox.fake';

const START = Date.parse('2026-11-23T08:00:00Z');
const PROBES = [
  '0b6c1d2e-3f40-4a51-8b62-7c8d9e0f1a21',
  '0b6c1d2e-3f40-4a51-8b62-7c8d9e0f1a22',
  '0b6c1d2e-3f40-4a51-8b62-7c8d9e0f1a23',
];

/** A store whose clock moves one second on with each event it is given. */
function storeWith(probes: readonly string[]): FakeOutboxStore {
  let now = START;
  const store = new FakeOutboxStore(() => new Date(now));
  for (const probe_id of probes) {
    store.enqueue({ kind: 'events.probe', payload: { probe_id } });
    now += 1_000;
  }
  return store;
}

/** The probes one drain of all PROBES delivers, in the order the handler saw them. */
async function delivered(batch: number): Promise<string[]> {
  const transport = new OutboxTickerTransport(storeWith(PROBES), { batch });
  const seen: string[] = [];
  const note = (event: { payload: { probe_id: string } }): Promise<void> => {
    seen.push(event.payload.probe_id);
    return Promise.resolve();
  };
  transport.start(handlersOf([{ 'events.probe': note }]));
  await transport.drainOnce();
  await transport.stop();
  return seen;
}

describe('OutboxTickerTransport: the order of delivery', () => {
  it('hands a batch over oldest first, though the claim returns it in any order', async () => {
    await expect(delivered(25)).resolves.toEqual(PROBES);
  });

  it('keeps that order from one batch to the next', async () => {
    await expect(delivered(2)).resolves.toEqual(PROBES);
  });
});
