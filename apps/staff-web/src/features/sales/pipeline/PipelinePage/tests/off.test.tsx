import { aPipelineCard } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { aBoard, answerBoard, pipelineCalls } from '@/features/sales/pipeline/testing/pipeline-api';
import { renderPipeline } from '@/features/sales/pipeline/testing/pipeline-harness';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/contacts/testing/fake-link')).FakeLink,
  useNavigate: () => vi.fn(),
}));

afterEach(() => mockApi.reset());

describe('the pipeline behind crm_pipeline_enabled', () => {
  it('off (the default): not found, and not one pipeline request', async () => {
    answerBoard(mockApi, aBoard([aPipelineCard().build()]));
    renderPipeline({ on: false });
    expect(await screen.findByText(t.common.notFound)).toBeTruthy();
    expect(pipelineCalls(mockApi)).toEqual([]);
  });

  it('on without pipeline.read: not found and nothing asked', async () => {
    answerBoard(mockApi, aBoard([]));
    renderPipeline({ keys: ['inbox.read'] });
    expect(await screen.findByText(t.common.notFound)).toBeTruthy();
    expect(pipelineCalls(mockApi)).toEqual([]);
  });

  it('on: the title, the note, the two tabs and the board', async () => {
    answerBoard(mockApi, aBoard([aPipelineCard().named('عميل المسار').build()]));
    renderPipeline();
    expect(await screen.findByText('عميل المسار')).toBeTruthy();
    expect(screen.getByText(t.crm.pipeline.note)).toBeTruthy();
    expect(
      screen.getByRole('tab', { name: t.crm.pipeline.tabs.board, selected: true }),
    ).toBeTruthy();
    expect(pipelineCalls(mockApi)).toEqual(['GET /crm/pipeline']);
  });

  it('shows the loading failure with a retry', async () => {
    mockApi.onRead(() => Promise.reject(new Error('offline')));
    renderPipeline();
    expect(await screen.findByText(t.crm.pipeline.states.failed)).toBeTruthy();
    expect(screen.getByRole('button', { name: t.common.retry })).toBeTruthy();
  });
});
