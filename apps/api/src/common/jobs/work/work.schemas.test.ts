import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { TableDelivery } from './table';
import { FakeWorkStore } from './testing/work-store.fake';
import { deliveryFor } from './work-delivery.registry';
import { WORK_SHAPE } from './work.schemas';

const env = z.object(WORK_SHAPE);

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

  it('the registry has a factory for the default', () => {
    const store = new FakeWorkStore(() => 0);
    expect(deliveryFor('table', { store })).toBeInstanceOf(TableDelivery);
  });
});
