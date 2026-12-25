import { describe, expect, it } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import { PipelinesRepo } from '@/modules/sales/pipeline/pipelines';

const VIEWER = 'a1000000-0000-4000-8000-000000000001';
const ID = 'd1000000-0000-4000-8000-000000000001';
const taken = (index: string) => ({
  ...PG_ERRORS.unique,
  message: `duplicate key value violates unique constraint "${index}"`,
});
const NAME_TAKEN = { status: 409, body: { code: 'name_taken', message: 'name_taken' } };

describe('PipelinesRepo: a live name already taken (migration 20261230000130)', () => {
  it('a pipeline name is 409 name_taken, on create and on rename', async () => {
    for (const id of [null, ID]) {
      const { db } = fakeDb({
        'rpc:crm_pipeline_save': [{ error: taken('pipelines_live_name_key') }],
      });
      const save = new PipelinesRepo(db).savePipeline({ viewer: VIEWER, id, name: 'مسار' });
      expect(await answerOfRejection(save)).toEqual(NAME_TAKEN);
    }
  });

  it('a stage name is 409 name_taken, on create and on rename', async () => {
    for (const id of [null, ID]) {
      const error = taken('pipeline_stages_live_name_key');
      const { db } = fakeDb({ 'rpc:crm_stage_save': [{ error }] });
      const ask = { viewer: VIEWER, pipeline: ID, id, name: 'مرحلة' };
      expect(await answerOfRejection(new PipelinesRepo(db).saveStage(ask))).toEqual(NAME_TAKEN);
    }
  });

  it('another unique violation stays the plain 409 duplicate', async () => {
    const { db } = fakeDb({ 'rpc:crm_pipeline_save': [{ error: PG_ERRORS.unique }] });
    const save = new PipelinesRepo(db).savePipeline({ viewer: VIEWER, id: null, name: 'مسار' });
    expect(await answerOfRejection(save)).toEqual({ status: 409, body: { message: 'duplicate' } });
  });
});
