import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { BullmqDelivery } from './bullmq';
import { TableDelivery } from './table';
import { FakeWorkStore } from './testing/work-store.fake';
import { deliveryFor } from './work-delivery.registry';
import { WORK_SHAPE } from './work.schemas';

const env = z.object(WORK_SHAPE);

describe('deliveryFor', () => {
  const deps = { store: new FakeWorkStore(() => 0), queueUrl: undefined, fills: true };

  it('table needs nothing but the rows', () => {
    expect(deliveryFor('table', deps)).toBeInstanceOf(TableDelivery);
  });

  it('bullmq connects to nothing before it starts', async () => {
    const delivery = deliveryFor('bullmq', { ...deps, queueUrl: 'redis://127.0.0.1:1' });
    expect(delivery).toBeInstanceOf(BullmqDelivery);
    await expect(delivery.stop(1_000)).resolves.toBe('stopped');
  });

  it('bullmq without the address of its store stops the start, and says what is missing', () => {
    expect(() => deliveryFor('bullmq', deps)).toThrow('WORK_DELIVERY=bullmq needs WORK_QUEUE_URL');
  });
});

describe('WORK_DELIVERY and WORK_OFF', () => {
  it.each([{}, { WORK_DELIVERY: '', WORK_OFF: ' ' }])(
    'unset or blank %j: the table, all open',
    (raw) => {
      expect(env.parse(raw)).toEqual({ WORK_DELIVERY: 'table', WORK_OFF: [] });
    },
  );

  it('WORK_OFF is a list of kinds, by comma or space', () => {
    const { WORK_OFF } = env.parse({ WORK_OFF: 'report.paper, push.send  x.y' });
    expect(WORK_OFF).toEqual(['report.paper', 'push.send', 'x.y']);
  });

  it('an unknown delivery is refused', () => {
    expect(env.safeParse({ WORK_DELIVERY: 'kafka' }).success).toBe(false);
  });

  it('the address the server builds without a password does not stop a process', () => {
    const url = 'redis://:@ayat-queue:6379';
    expect(env.parse({ WORK_QUEUE_URL: url }).WORK_QUEUE_URL).toBe(url);
  });

  it('the address of the queue store is redis:// or rediss://, and an error never shows it', () => {
    const url = 'redis://:secret@ayat-queue:6379';
    expect(env.parse({ WORK_QUEUE_URL: url }).WORK_QUEUE_URL).toBe(url);
    expect(env.parse({ WORK_QUEUE_URL: ' ' }).WORK_QUEUE_URL).toBeUndefined();
    for (const wrong of ['https://:secret@ayat-queue', ':secret@ayat-queue:6379']) {
      const { error } = env.safeParse({ WORK_QUEUE_URL: wrong });
      expect(error?.message).toMatch(/WORK_QUEUE_URL/);
      expect(error?.message).not.toMatch(/secret/);
    }
  });
});
