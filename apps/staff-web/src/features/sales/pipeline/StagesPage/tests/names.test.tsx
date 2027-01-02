import { aPipelinesView } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { showStages } from './stages.testing';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
afterEach(() => mockApi.reset());

const S = t.crm.pipeline.stagesPage;
const view = aPipelinesView().build();
const [first] = view.pipelines[0]?.stages ?? [];
const spoken = (words: string, name = '') => words.replace('{name}', `\u2068${name}\u2069`);
const taken = () => Promise.reject(new ApiError(409, { code: 'name_taken' }));

describe('a name already in use (409 name_taken)', () => {
  it('a new pipeline: the words under the field, the dialog stays open', async () => {
    mockApi.onWrite(taken);
    showStages({ api: mockApi, view });
    fireEvent.click(await screen.findByRole('button', { name: S.newPipeline }));
    const dialog = await screen.findByRole('dialog', { name: S.newPipeline });
    const field = within(dialog).getByRole('textbox', { name: new RegExp(S.pipelineName) });
    fireEvent.change(field, { target: { value: 'مسار الباقات' } });
    fireEvent.click(within(dialog).getByRole('button', { name: S.save }));
    expect(await within(dialog).findByText(t.crm.pipeline.errors.name_taken)).toBeTruthy();
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByRole('dialog', { name: S.newPipeline })).toBeTruthy();
  });

  it('a renamed stage: the same words under its field', async () => {
    mockApi.onWrite(taken);
    showStages({ api: mockApi, view });
    const rename = await screen.findByRole('button', { name: spoken(S.renameSpoken, first?.name) });
    fireEvent.click(rename);
    const dialog = await screen.findByRole('dialog', { name: S.rename });
    const field = within(dialog).getByRole('textbox', { name: new RegExp(S.stageName) });
    fireEvent.change(field, { target: { value: 'عرض السعر' } });
    fireEvent.click(within(dialog).getByRole('button', { name: S.save }));
    expect(await within(dialog).findByText(t.crm.pipeline.errors.name_taken)).toBeTruthy();
  });
});
