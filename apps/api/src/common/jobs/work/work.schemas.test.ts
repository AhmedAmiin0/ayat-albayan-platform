import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { BullmqDelivery } from './bullmq';
import { TableDelivery } from './table';
import { FakeWorkStore } from './testing/work-store.fake';
import { deliveryFor } from './work-delivery.registry';
import { WORK_SHAPE } from './work.schemas';

const library = vi.hoisted(() => ({ loaded: 0 }));
vi.mock('bullmq', async (original) => {
  library.loaded += 1;
  return original();
});

const env = z.object(WORK_SHAPE);

describe('deliveryFor', () => {
  const deps = { store: new FakeWorkStore(() => 0), queueUrl: undefined, fills: true };

  it('table needs nothing but the rows, and never loads the queue library', async () => {
    expect(await deliveryFor('table', deps)).toBeInstanceOf(TableDelivery);
    expect(library.loaded).toBe(0);
  });

  it('bullmq connects to nothing before it starts', async () => {
    const delivery = await deliveryFor('bullmq', { ...deps, queueUrl: 'redis://127.0.0.1:1' });
    expect(delivery).toBeInstanceOf(BullmqDelivery);
    await expect(delivery.stop(1_000)).resolves.toBe('stopped');
  });

  it.each([
    'redis://:abc123@ayat-queue:6379',
    'redis://:@ayat-queue:6379',
    'rediss://default:abc123@queue.test:6380/1',
  ])('bullmq takes the address %s', async (queueUrl) => {
    expect(await deliveryFor('bullmq', { ...deps, queueUrl })).toBeInstanceOf(BullmqDelivery);
  });

  it.each([
    undefined,
    'https://:secret@ayat-queue',
    ':secret@ayat-queue:6379',
    'redis://:sec/ret@ayat-queue:6379',
    'redis://:sec#ret@ayat-queue:6379',
    'redis://:sec%zzret@ayat-queue:6379',
    'redis://:sec-ret@ayat-queue:6379',
    'redis://ayat-queue:6379?password=secret',
    'REDISS://:secret@ayat-queue:6379',
  ])(
    'bullmq stops the start at %s, says what it needs and never shows a password',
    async (queueUrl) => {
      const said = await deliveryFor('bullmq', { ...deps, queueUrl }).then(String, String);
      expect(said).toMatch(/^Error: WORK_DELIVERY=bullmq needs WORK_QUEUE_URL.*letters and digits/);
      expect(said).not.toMatch(/sec|ret/);
    },
  );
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

  it.each(['redis://:@ayat-queue:6379', 'redis://:sec/ret@ayat-queue:6379'])(
    'the address %s stops nobody while the table delivers',
    (url) => expect(env.parse({ WORK_QUEUE_URL: url }).WORK_QUEUE_URL).toBe(url),
  );

  it('a blank address is none', () => {
    expect(env.parse({ WORK_QUEUE_URL: ' ' }).WORK_QUEUE_URL).toBeUndefined();
  });
});
