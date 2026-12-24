import { aPipelineCard } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router';
import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { parsePipelineSearch, PipelinePage } from '@/features/sales/pipeline';
import {
  aBoard,
  answerBoard,
  answerPage,
  movesOf,
} from '@/features/sales/pipeline/testing/pipeline-api';
import { renderPipeline } from '@/features/sales/pipeline/testing/pipeline-harness';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

afterEach(() => mockApi.reset());
const P = t.crm.pipeline;
const NAME = 'عميلة تنتظر موعدا';
const card = aPipelineCard()
  .inStage('contacted')
  .named(NAME)
  .withMoves(
    movesOf('contacted', {
      trial_booked: { kind: 'action', reason: 'book_trial', opens: 'wizard' },
    }),
  )
  .build();

/** The admin page and the wizard under one memory router, as the app routes them. */
function routerAt(url: string) {
  const root = createRootRoute({ component: Outlet });
  const pipeline = createRoute({
    getParentRoute: () => root,
    path: '/admin/pipeline',
    validateSearch: parsePipelineSearch,
    component: function Page() {
      const search = pipeline.useSearch();
      // Only the URL holds the tab, stage and owner here: nothing in this test changes them.
      return <PipelinePage base="admin" search={search} onSearch={() => undefined} />;
    },
  });
  const book = createRoute({ getParentRoute: () => root, path: '/admin/book', component: Wizard });
  const history = createMemoryHistory({ initialEntries: [url] });
  return createRouter({ routeTree: root.addChildren([pipeline, book]), history });
}

function Wizard() {
  return <h1>wizard</h1>;
}

describe('the pipeline URL survives the wizard (guard)', () => {
  it('coming back opens the same tab, stage and owner', async () => {
    answerBoard(mockApi, aBoard([card], { owner: 'none' }));
    answerPage(mockApi, { stage: 'contacted', items: [card] });
    const router = routerAt('/admin/pipeline?tab=list&stage=contacted&owner=none');
    renderPipeline({ page: <RouterProvider router={router} /> });
    fireEvent.click(
      await screen.findByRole('button', { name: P.card.moveSpoken.replace('{name}', NAME) }),
    );
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: t.enums.leadStatus.trial_booked }));
    expect(await screen.findByRole('heading', { name: 'wizard' })).toBeTruthy();
    expect(router.state.location.pathname).toBe('/admin/book');
    act(() => router.history.back());
    expect(await screen.findByText(NAME)).toBeTruthy();
    expect(router.state.location.search).toEqual({
      tab: 'list',
      stage: 'contacted',
      owner: 'none',
    });
    expect(screen.getByRole('tab', { selected: true, name: /تم التواصل/ })).toBeTruthy();
    expect(screen.getByRole('combobox', { name: P.owner.label })).toHaveProperty('value', 'none');
  });
});
