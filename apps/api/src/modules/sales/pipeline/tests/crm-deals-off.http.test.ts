import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { fresh, pipelineApp, type PipelineApp } from './pipeline.fakes';
import { CHAT, CONTACT, DEAL, PIPE, STAGE, STAGE2 } from './deal-row.builder';

// docs/77-crm-pipeline-plan «The switch»: with crm_pipeline_enabled off every route of custom
// pipelines, deals and the stage source answers 404, whatever the source, and reads nothing.

const ROUTES = [
  { method: 'GET', url: '/crm/pipeline/custom' },
  { method: 'GET', url: `/crm/pipeline/custom/cards?pipeline=${PIPE}&stage=${STAGE}` },
  { method: 'GET', url: `/crm/pipeline/deals?conversation=${CHAT}` },
  { method: 'GET', url: '/crm/pipeline/contacts' },
  {
    method: 'POST',
    url: '/crm/pipeline/deals',
    body: { pipeline_id: PIPE, stage_id: STAGE, contact_id: CONTACT, title: 'باقة' },
  },
  { method: 'PATCH', url: `/crm/pipeline/deals/${DEAL}`, body: { archived: true } },
  { method: 'POST', url: `/crm/pipeline/deals/${DEAL}/move`, body: { from: STAGE, to: STAGE2 } },
  { method: 'GET', url: '/crm/pipelines' },
  { method: 'POST', url: '/crm/pipelines', body: { name: 'مسار' } },
  { method: 'PATCH', url: `/crm/pipelines/${PIPE}`, body: { shift: 'up' } },
  { method: 'POST', url: `/crm/pipelines/${PIPE}/stages`, body: { name: 'مرحلة' } },
  { method: 'PATCH', url: `/crm/pipelines/stages/${STAGE}`, body: { archived: true } },
  { method: 'PUT', url: '/admin/crm/pipeline/source', body: { source: 'lead_status' } },
] as const;

describe('custom pipelines, deals and the source with crm_pipeline_enabled off', () => {
  let t: PipelineApp;
  beforeAll(async () => {
    t = await pipelineApp();
  });
  afterAll(() => t.app.close());

  describe.each(['lead_status', 'custom'] as const)('source %s', (source) => {
    beforeEach(() => fresh(t, { pipeline: false, inbox: true, contacts: true, source }));

    it.each(ROUTES)('$method $url answers 404 crm_section_off', async (r) => {
      const res = await t.call({ ...r });
      expect([res.statusCode, res.json().code]).toEqual([404, 'crm_section_off']);
      const fns = [...Object.values(t.deals), ...Object.values(t.pipelines)];
      for (const fn of fns) expect(fn).not.toHaveBeenCalled();
      expect(t.settings.write).not.toHaveBeenCalled();
      expect(t.audit.record).not.toHaveBeenCalled();
    });
  });
});
