import { mockCall } from '@ab/testing/mock-call';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import type { NameEdit } from '@/features/sales/pipeline/StagesPage/StagesPage.types';
import { useNameDialog } from './use-name-dialog';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
beforeEach(() => mockApi.reset());

const S = t.crm.pipeline.stagesPage;
const ID = 'd1000000-0000-4000-8000-000000000001';
const client = new QueryClient();
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
);
function draw(edit: NameEdit) {
  const ends = { onSaved: vi.fn(), onFailed: vi.fn(), onClose: vi.fn() };
  const { result } = renderHook(() => useNameDialog({ edit, ...ends }), { wrapper });
  const save = (name: string) =>
    act(async () => {
      result.current.form.setFieldValue('name', name);
      await result.current.form.handleSubmit();
    });
  return { ends, save, hook: result };
}
const renameOf = (route: 'update' | 'updateStage'): NameEdit => ({
  ...{ mode: 'rename', target: { route, id: ID, name: 'قديم' } },
});

describe('the name dialog', () => {
  it.each([
    { edit: { mode: 'newPipeline' } as const, title: S.newPipeline, label: S.pipelineName },
    { edit: { mode: 'newStage', pipelineId: ID } as const, title: S.newStage, label: S.stageName },
    { edit: renameOf('update'), title: S.rename, label: S.pipelineName },
    { edit: renameOf('updateStage'), title: S.rename, label: S.stageName },
  ])('«$title» names $label and saves it', async ({ edit, title, label }) => {
    mockApi.onWrite(async () => ({ id: ID }));
    const { ends, save, hook } = draw(edit);
    expect([hook.current.dialog.title, hook.current.label]).toEqual([title, label]);
    await save('جديد');
    await waitFor(() => expect(ends.onSaved).toHaveBeenCalledOnce());
    expect(mockApi.writes()).toEqual([expect.objectContaining({ body: { name: 'جديد' } })]);
  });

  it('a refused name is said to the page too, and nothing is saved', async () => {
    mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'name_taken' })));
    const { ends, save } = draw({ mode: 'newPipeline' });
    await save('مسار');
    expect(ends.onFailed).toHaveBeenCalledWith(t.crm.pipeline.errors.name_taken);
    expect(ends.onSaved).not.toHaveBeenCalled();
  });
});
