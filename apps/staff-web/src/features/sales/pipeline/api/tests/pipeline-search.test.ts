import { describe, expect, it } from 'vitest';
import { parsePipelineSearch, pipelineNavCan } from '@/features/sales/pipeline/api';
import { moveFailureOf } from '@/features/sales/pipeline/api';
import { ApiError } from '@ab/web-kit';

describe('the pipeline URL', () => {
  it('keeps what parses and drops the rest, never an error', () => {
    expect(
      parsePipelineSearch({ tab: 'list', stage: 'lost', owner: 'mine', after: ['c1'] }),
    ).toEqual({ tab: 'list', stage: 'lost', owner: 'mine', after: ['c1'] });
    expect(parsePipelineSearch({ tab: 'kanban', stage: 'won', owner: 'x' })).toEqual({
      tab: undefined,
      stage: undefined,
      owner: undefined,
      after: undefined,
    });
  });
});

describe('pipelineNavCan', () => {
  it('hides the pipeline entries while the section is off, and nothing else', () => {
    const can = pipelineNavCan(() => true, false);
    expect([can('pipeline.read'), can('pipeline.manage'), can('contacts.read')]).toEqual([
      false,
      false,
      true,
    ]);
    expect(pipelineNavCan(() => true, true)('pipeline.read')).toBe(true);
  });
});

describe('moveFailureOf', () => {
  it('reads the 409 body, 404 as gone, and anything else as failed', () => {
    const changed = new ApiError(409, { code: 'stage_changed', stage: 'lost' });
    expect(moveFailureOf(changed)).toMatchObject({ code: 'stage_changed', stage: 'lost' });
    expect(moveFailureOf(new ApiError(404, { code: 'lead_not_found' }))).toEqual({ code: 'gone' });
    expect(moveFailureOf(new TypeError('offline'))).toEqual({ code: 'failed' });
    expect(moveFailureOf(new ApiError(500, 'boom'))).toEqual({ code: 'failed' });
  });
});
