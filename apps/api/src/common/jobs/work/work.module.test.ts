import { Test } from '@nestjs/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WorkRepo } from './repo';
import { deliveryFor } from './work-delivery.registry';
import { WorkModule } from './work.module';

vi.mock('./work-delivery.registry', () => ({ deliveryFor: vi.fn(() => ({})) }));

const QUEUE = 'redis://127.0.0.1:1';

afterEach(() => vi.unstubAllEnvs());

describe('WorkModule: who offers the work that is due', () => {
  it.each([
    ['all', true],
    ['worker', true],
    ['taker', false],
    ['api', false],
  ])('%s: %s', async (role, fills) => {
    vi.stubEnv('APP_ROLE', role);
    vi.stubEnv('WORK_DELIVERY', 'bullmq');
    vi.stubEnv('WORK_QUEUE_URL', QUEUE);
    const store = {};
    const module = Test.createTestingModule({ imports: [WorkModule] });
    await module.overrideProvider(WorkRepo).useValue(store).compile();
    expect(deliveryFor).toHaveBeenLastCalledWith('bullmq', { store, queueUrl: QUEUE, fills });
  });
});
