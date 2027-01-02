import { describe, expect, it, vi } from 'vitest';
import { fakeSettings } from '@/common/settings/settings.fakes';
import { PipelineSource } from '@/modules/sales/pipeline/common';

// An unknown stored value (read as lead_status) is covered over HTTP in
// crm-pipeline-source.http.test.ts, where the store answers raw values.

describe('PipelineSource', () => {
  it.each(['custom', 'lead_status'] as const)('reads %s', async (stored) => {
    const source = new PipelineSource(fakeSettings({ crm_pipeline_source: stored }));
    expect(await source.read()).toBe(stored);
  });

  it('reads the default as lead statuses', async () => {
    expect(await new PipelineSource(fakeSettings()).read()).toBe('lead_status');
  });

  it('assertIs passes the source in use and refuses the other with 409 source_changed', async () => {
    const source = new PipelineSource(fakeSettings({ crm_pipeline_source: 'custom' }));
    await expect(source.assertIs('custom')).resolves.toBeUndefined();
    await expect(source.assertIs('lead_status')).rejects.toMatchObject({
      response: { code: 'source_changed' },
      status: 409,
    });
  });

  it('writes only its own key, stamped with the actor', async () => {
    const store = fakeSettings();
    await new PipelineSource(store).write('custom', 'actor-1');
    expect(vi.mocked(store.write)).toHaveBeenCalledWith(
      { crm_pipeline_source: 'custom' },
      'actor-1',
    );
  });
});
