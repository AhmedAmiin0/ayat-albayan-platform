import { describe, expect, it, vi } from 'vitest';
import type { PipelineUpdateBody } from '@ab/shared';
import { runChange } from '@/modules/sales/pipeline/pipelines';

const ID = 'd1000000-0000-4000-8000-000000000001';
const ask = { viewer: 'v', id: ID, custom: true };

const repoOf = () => ({
  savePipeline: vi.fn(async (_a: object): Promise<string | null> => ID),
  saveStage: vi.fn(async (_a: object): Promise<string | null> => null),
  shiftPipeline: vi.fn(async (_a: object): Promise<string | null> => null),
  shiftStage: vi.fn(async (_a: object): Promise<string | null> => ID),
  archivePipeline: vi.fn(async (_a: object): Promise<string> => 'pipeline_in_use'),
  archiveStage: vi.fn(async (_a: object): Promise<string> => 'archived'),
});

describe('runChange', () => {
  it('a save or a shift answers saved for an id and not_found for null', async () => {
    const repo = repoOf();
    const run = (target: 'pipeline' | 'stage', body: PipelineUpdateBody) =>
      runChange(repo, { target, body, ask });
    expect(await run('pipeline', { name: 'x' })).toBe('saved');
    expect(await run('stage', { name: 'x' })).toBe('not_found');
    expect(await run('pipeline', { shift: 'up' })).toBe('not_found');
    expect(await run('stage', { shift: 'down' })).toBe('saved');
    expect(repo.saveStage).toHaveBeenCalledWith({ viewer: 'v', pipeline: null, id: ID, name: 'x' });
    expect(repo.shiftPipeline).toHaveBeenCalledWith({ viewer: 'v', id: ID, step: -1 });
    expect(repo.shiftStage).toHaveBeenCalledWith({ viewer: 'v', id: ID, step: 1 });
  });

  it('an archive answers its own outcome and passes custom', async () => {
    const repo = repoOf();
    const body = { archived: true } as const;
    expect(await runChange(repo, { target: 'pipeline', body, ask })).toBe('pipeline_in_use');
    expect(await runChange(repo, { target: 'stage', body, ask })).toBe('archived');
    expect(repo.archiveStage).toHaveBeenCalledWith({ viewer: 'v', id: ID, custom: true });
  });
});
