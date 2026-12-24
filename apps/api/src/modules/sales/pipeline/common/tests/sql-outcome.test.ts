import { HttpException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { doneOrThrow } from '@/modules/sales/pipeline/common';

const STAGE = 'd2000000-0000-4000-8000-000000000001';

const thrown = (outcome: string, stage: string | null = null) => {
  try {
    doneOrThrow({ outcome, missing: 'deal_not_found', stage });
  } catch (e) {
    if (e instanceof HttpException) return [e.getStatus(), e.getResponse()];
    throw e;
  }
  return null;
};

describe('doneOrThrow', () => {
  it.each(['created', 'moved', 'saved', 'archived', 'same'])('%s is done', (outcome) => {
    expect(doneOrThrow({ outcome, missing: 'x' })).toBe(outcome);
  });

  it.each([
    ['forbidden', 403, 'pipeline_forbidden'],
    ['not_found', 404, 'deal_not_found'],
    ['contact_missing', 404, 'contact_missing'],
    ['stage_missing', 409, 'stage_missing'],
    ['stage_not_empty', 409, 'stage_not_empty'],
    ['pipeline_not_empty', 409, 'pipeline_not_empty'],
    ['pipeline_in_use', 409, 'pipeline_in_use'],
  ])('%s is %i %s, without a stage', (outcome, status, code) => {
    expect(thrown(outcome, STAGE)).toEqual([status, { code, message: code }]);
  });

  it('stage_changed carries the stage the row is in now', () => {
    expect(thrown('stage_changed', STAGE)).toEqual([
      409,
      { code: 'stage_changed', message: 'stage_changed', stage: STAGE },
    ]);
  });

  it('an outcome this build does not know is an error, never a success', () => {
    expect(() => doneOrThrow({ outcome: 'won', missing: 'x' })).toThrow();
  });
});
