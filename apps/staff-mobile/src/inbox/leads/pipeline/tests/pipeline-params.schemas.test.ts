import { pipelineParamsSchema } from '@/inbox/leads/pipeline/pipeline-params.schemas';

const PIPELINE = 'd1000000-0000-4000-8000-000000000001';
const PERSON = 'a1000000-0000-4000-8000-0000000000aa';

test('a pipeline, a stage and an owner are read from the route', () => {
  const raw = { pipeline: PIPELINE, stage: 'contacted', owner: PERSON };
  expect(pipelineParamsSchema.parse(raw)).toEqual(raw);
  expect(pipelineParamsSchema.parse({ owner: 'mine' })).toEqual({ owner: 'mine' });
});

test('anything unknown is the default: no pipeline, no stage, no owner', () => {
  const raw = { pipeline: 'nope', stage: ['a', 'b'], owner: 'everyone', other: 'x' };
  expect(pipelineParamsSchema.parse(raw)).toEqual({
    pipeline: undefined,
    stage: undefined,
    owner: undefined,
  });
  expect(pipelineParamsSchema.parse({})).toEqual({});
  expect(pipelineParamsSchema.parse({ stage: 'x'.repeat(65) }).stage).toBeUndefined();
});
