import { aPipelineCard } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { aBoard, answerBoard, answerPage } from '@/features/sales/pipeline/testing/pipeline-api';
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

afterEach(() => {
  mockApi.reset();
  vi.unstubAllGlobals();
});
const P = t.crm.pipeline;
const lost = aPipelineCard().inStage('lost').named('عميلة مفقودة').build();

describe('the pipeline URL', () => {
  it('the list on no stage opens the first stage with a card', async () => {
    answerBoard(mockApi, aBoard([lost]));
    answerPage(mockApi, { stage: 'lost', items: [lost] });
    renderPipeline({ search: { tab: 'list' } });
    expect(await screen.findByText('عميلة مفقودة')).toBeTruthy();
    const chip = screen.getByRole('tab', { selected: true, name: /عميل مفقود/ });
    expect(chip).toBeTruthy();
    const read = mockApi.reads().find((r) => r.path.startsWith('/crm/pipeline/cards'));
    expect(read?.path).toContain('stage=lost');
  });

  it('«عرض الكل (n)» opens the list on that stage, dropping the walked pages', async () => {
    const onSearch = vi.fn();
    answerBoard(mockApi, aBoard([lost], { counts: { lost: 14 } }));
    renderPipeline({ onSearch, search: { after: ['c1'] } });
    fireEvent.click(
      await screen.findByRole('button', { name: P.states.showAllCount.replace('{n}', '14') }),
    );
    expect(onSearch).toHaveBeenLastCalledWith({
      tab: 'list',
      stage: 'lost',
      owner: undefined,
      after: undefined,
    });
  });

  it('the owner filter writes «الكل» for sales and leaves the role default out', async () => {
    const onSearch = vi.fn();
    answerBoard(mockApi, aBoard([], { owner: 'mine' }));
    renderPipeline({ base: 'sales', onSearch });
    const select = await screen.findByRole('combobox', { name: P.owner.label });
    fireEvent.change(select, { target: { value: 'all' } });
    expect(onSearch).toHaveBeenLastCalledWith(expect.objectContaining({ owner: 'all' }));
    fireEvent.change(select, { target: { value: 'none' } });
    expect(onSearch).toHaveBeenLastCalledWith(expect.objectContaining({ owner: 'none' }));
  });

  it('an empty «عملائي» board offers to show all', async () => {
    const onSearch = vi.fn();
    answerBoard(mockApi, aBoard([], { owner: 'mine' }));
    renderPipeline({ base: 'sales', onSearch });
    expect(await screen.findByText(P.states.emptyMine)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: P.states.showAll }));
    expect(onSearch).toHaveBeenLastCalledWith(expect.objectContaining({ owner: 'all' }));
  });

  it('under 768 px only the list: no board and no tabs, the tab left in the URL unread', async () => {
    vi.stubGlobal('matchMedia', (q: string) => ({
      matches: q.includes('max-width: 47.99rem'),
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
    answerBoard(mockApi, aBoard([lost]));
    answerPage(mockApi, { stage: 'lost', items: [lost] });
    renderPipeline({ search: { tab: 'board' } });
    expect(await screen.findByText('عميلة مفقودة')).toBeTruthy();
    expect(screen.queryByRole('tab', { name: P.tabs.board })).toBeNull();
    expect(screen.queryByRole('group', { name: P.title })).toBeNull();
  });

  it('pages by keyset: next walks the cursor, previous goes back', async () => {
    const onSearch = vi.fn();
    answerBoard(mockApi, aBoard([lost]));
    answerPage(mockApi, { stage: 'lost', items: [lost], next: 'c2' });
    renderPipeline({ search: { tab: 'list', stage: 'lost' }, onSearch });
    const pager = await screen.findByRole('navigation', { name: P.title });
    fireEvent.click(await within(pager).findByRole('button', { name: P.states.next }));
    expect(onSearch).toHaveBeenLastCalledWith(expect.objectContaining({ after: ['c2'] }));
    fireEvent.click(within(pager).getByRole('button', { name: P.states.previous }));
    expect(onSearch).toHaveBeenLastCalledWith(expect.objectContaining({ after: [] }));
  });
});
