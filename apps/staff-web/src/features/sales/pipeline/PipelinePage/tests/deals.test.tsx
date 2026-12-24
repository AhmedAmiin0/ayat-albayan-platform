import { aDealBoard, aDealCard } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import {
  answerDealBoard,
  answerDealPage,
  DEAL_KEYS,
} from '@/features/sales/pipeline/testing/deal-api';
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

/** A name inside a sentence is isolated (U+2068 … U+2069). */
const iso = (name: string) => `\u2068${name}\u2069`;
afterEach(() => mockApi.reset());
const P = t.crm.pipeline;
const D = P.deals;
const keys = [...DEAL_KEYS];
const deal = aDealCard().titled('باقة الأخوين').build();
const board = aDealBoard().withCards([deal]).build();

describe('the deal board (custom source)', () => {
  it('stages, cards, the picker, «صفقة جديدة», «+ إضافة» and the custom note', async () => {
    answerDealBoard(mockApi, board);
    renderPipeline({ keys, source: 'custom' });
    expect(await screen.findByRole('article', { name: 'باقة الأخوين' })).toBeTruthy();
    expect(screen.getByRole('region', { name: /تواصل أول/ })).toBeTruthy();
    expect(screen.getByRole<HTMLSelectElement>('combobox', { name: P.picker.label }).value).toBe(
      board.pipeline.id,
    );
    expect(screen.getByRole('button', { name: D.new })).toBeTruthy();
    expect(
      screen.getByRole('button', { name: D.addSpoken.replace('{stage}', iso('عرض السعر')) }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t.common.more }));
    expect(screen.getByText(P.customNote).closest('[hidden]')).toBeNull();
    expect(screen.queryByText(P.note)).toBeNull();
    expect(screen.getByText(D.empty)).toBeTruthy();
    expect(pipelineCalls(mockApi)).toEqual(['GET /crm/pipeline/custom']);
  });

  it('a read-only viewer gets no «صفقة جديدة», no «+ إضافة» and no move', async () => {
    answerDealBoard(mockApi, aDealBoard().withCards([deal]).readOnly().build());
    renderPipeline({ keys: ['pipeline.read', 'contacts.read'], source: 'custom' });
    await screen.findByRole('article', { name: 'باقة الأخوين' });
    expect(screen.queryByRole('button', { name: D.new })).toBeNull();
    expect(screen.queryByRole('button', { name: /إضافة صفقة/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /نقل/ })).toBeNull();
  });

  it('on lead statuses: no picker, no «صفقة جديدة», no «+ إضافة», no deal request', async () => {
    answerBoard(mockApi, aBoard([]));
    renderPipeline({ keys: [...keys, 'settings.write'] });
    fireEvent.click(await screen.findByRole('button', { name: t.common.more }));
    expect(screen.getByText(P.settingsNote).closest('[hidden]')).toBeNull();
    expect(screen.queryByRole('combobox', { name: P.picker.label })).toBeNull();
    expect(screen.queryByRole('button', { name: D.new })).toBeNull();
    expect(screen.queryByRole('button', { name: /إضافة صفقة/ })).toBeNull();
    expect(pipelineCalls(mockApi)).toEqual(['GET /crm/pipeline']);
  });

  it('403 without contacts.read says why', async () => {
    mockApi.onRead(() => Promise.reject(new ApiError(403, { code: 'contacts_required' })));
    renderPipeline({ keys: ['pipeline.read'], source: 'custom' });
    expect(await screen.findByText(P.errors.contacts_required)).toBeTruthy();
  });

  it('switched to the other source while open: reloads the settings and says so', async () => {
    mockApi.onRead((r) =>
      r.path.startsWith('/crm/')
        ? Promise.reject(new ApiError(409, { code: 'source_changed' }))
        : undefined,
    );
    renderPipeline({ keys, source: 'custom' });
    expect(await screen.findByText(P.errors.source_changed)).toBeTruthy();
    await waitFor(() =>
      expect(mockApi.reads().some((r) => r.path.startsWith('/settings/public'))).toBe(true),
    );
  });

  it('the picker writes the pipeline and drops the stage and the walked pages', async () => {
    const onSearch = vi.fn();
    const other = { id: 'd1000000-0000-4000-8000-000000000002', name: 'مسار ثان' };
    answerDealBoard(mockApi, { ...board, pipelines: [board.pipeline, other] });
    renderPipeline({ keys, source: 'custom', onSearch, search: { after: ['c1'] } });
    fireEvent.change(await screen.findByRole('combobox', { name: P.picker.label }), {
      target: { value: other.id },
    });
    expect(onSearch).toHaveBeenLastCalledWith(
      expect.objectContaining({ pipeline: other.id, stage: undefined, after: undefined }),
    );
  });

  it('«+ إضافة» opens the deal dialog on its stage', async () => {
    answerDealBoard(mockApi, board);
    mockApi.answer('GET', '/crm/pipeline/contacts', { items: [] });
    renderPipeline({ keys, source: 'custom' });
    fireEvent.click(
      await screen.findByRole('button', { name: D.addSpoken.replace('{stage}', iso('عرض السعر')) }),
    );
    const dialog = await screen.findByRole('dialog', { name: D.new });
    expect(
      within(dialog).getByRole<HTMLSelectElement>('combobox', { name: new RegExp(D.stage) }).value,
    ).toBe(board.stages[1]?.id);
  });

  it('the list tab pages one stage of the chosen pipeline, 25 a page', async () => {
    const onSearch = vi.fn();
    answerDealBoard(mockApi, board);
    answerDealPage(mockApi, { stage: deal.stage_id, items: [deal], next: 'c2' });
    renderPipeline({ keys, source: 'custom', onSearch, search: { tab: 'list' } });
    expect(await screen.findByRole('article', { name: 'باقة الأخوين' })).toBeTruthy();
    const read = mockApi.reads().find((r) => r.path.startsWith('/crm/pipeline/custom/cards'));
    expect(read?.path).toContain(`pipeline=${board.pipeline.id}`);
    expect(read?.path).toContain(`stage=${deal.stage_id}`);
    expect(read?.path).toContain('limit=25');
    const pager = screen.getByRole('navigation', { name: t.common.pages });
    fireEvent.click(within(pager).getByRole('button', { name: P.states.next }));
    expect(onSearch).toHaveBeenLastCalledWith(expect.objectContaining({ after: ['c2'] }));
  });
});
