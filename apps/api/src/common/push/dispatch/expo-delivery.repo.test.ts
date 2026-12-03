import { describe, expect, it, vi } from 'vitest';
import type { Db } from '@/common/db/db.module';
import { expoDeliver } from '@/common/push/expo/expo-deliver';
import { ExpoDeliveryRepo } from './expo-delivery.repo';

vi.mock('@/common/push/expo/expo-deliver', () => ({ expoDeliver: vi.fn(async () => undefined) }));

describe('ExpoDeliveryRepo', () => {
  it('delivers through its own database client', async () => {
    const db = {} as Db;
    const transport = vi.fn(async () => []);
    const d = {
      transport,
      profile: { id: 'p1', push_tokens: ['t1'] },
      rowId: 'r1',
      text: { title: 't', body: 'b' },
      data: {},
    };
    await new ExpoDeliveryRepo(db).deliver(d);
    expect(vi.mocked(expoDeliver)).toHaveBeenCalledWith({ ...d, db });
  });
});
