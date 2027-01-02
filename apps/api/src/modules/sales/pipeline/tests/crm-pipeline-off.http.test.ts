import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { fresh, pipelineApp, switches, type PipelineApp } from './pipeline.fakes';
import { LEAD } from './pipeline-card-row.builder';

const ROUTES = [
  { method: 'GET', url: '/crm/pipeline' },
  { method: 'GET', url: '/crm/pipeline/cards?stage=new' },
  { method: 'POST', url: `/crm/pipeline/leads/${LEAD}/move`, body: { from: 'new', to: 'lost' } },
] as const;

describe('the pipeline routes with crm_pipeline_enabled off', () => {
  let t: PipelineApp;
  beforeAll(async () => {
    t = await pipelineApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    fresh(t, { pipeline: false, inbox: true, contacts: true });
  });

  it.each(ROUTES)('$method $url answers 404 crm_section_off and reads nothing', async (r) => {
    const res = await t.call({ ...r });
    expect([res.statusCode, res.json().code]).toEqual([404, 'crm_section_off']);
    for (const fn of Object.values(t.repo)) expect(fn).not.toHaveBeenCalled();
  });

  it.each([
    { inbox: false, contacts: false },
    { inbox: true, contacts: false },
    { inbox: false, contacts: true },
    { inbox: true, contacts: true },
  ])('answers once the section is on, whatever the others say (%o)', async (others) => {
    switches(t, { pipeline: true, ...others });
    expect((await t.call({ method: 'GET', url: '/crm/pipeline' })).statusCode).toBe(200);
  });
});
