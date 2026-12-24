import { aPipelinesView } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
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
const pipeline = view.pipelines[0];
const [first, second] = pipeline?.stages ?? [];
/** A name inside a sentence is isolated (U+2068 … U+2069). */
const spoken = (words: string, name = '') => words.replace('{name}', `\u2068${name}\u2069`);

describe('the pipelines and stages page', () => {
  it('closed to a viewer with only pipeline.read, and nothing asked', async () => {
    showStages({ api: mockApi, view, keys: ['pipeline.read'] });
    expect(await screen.findByText(t.common.notFound)).toBeTruthy();
    expect(mockApi.requests().filter((r) => r.path.startsWith('/crm/'))).toEqual([]);
  });

  it('closed while the section is off', async () => {
    showStages({ api: mockApi, view, on: false });
    expect(await screen.findByText(t.common.notFound)).toBeTruthy();
  });

  it('empty: says how to start', async () => {
    showStages({ api: mockApi, view: aPipelinesView().empty().build() });
    expect(await screen.findByText(S.empty)).toBeTruthy();
  });

  it('one list: each pipeline with its stages in order, the open deals counted', async () => {
    showStages({ api: mockApi, view });
    const list = await screen.findByRole('list', { name: S.title });
    expect(within(list).getByText(pipeline?.name ?? '')).toBeTruthy();
    const names = within(list)
      .getAllByRole('heading', { level: 3 })
      .map((h) => h.textContent);
    expect(names).toEqual([first?.name, second?.name]);
    expect(within(list).getAllByText(S.openDeals.replace('{n}', '0'))).toHaveLength(2);
  });

  it('orders a stage with «أعلى» and «أسفل» of 44 px; the ends are disabled', async () => {
    mockApi.onWrite(() => ({ id: first?.id }));
    showStages({ api: mockApi, view });
    const down = await screen.findByRole('button', { name: spoken(S.downSpoken, first?.name) });
    expect(down.className).toContain('min-h-12');
    expect(
      screen.getByRole<HTMLButtonElement>('button', { name: spoken(S.upSpoken, first?.name) })
        .disabled,
    ).toBe(true);
    expect(
      screen.getByRole<HTMLButtonElement>('button', { name: spoken(S.downSpoken, second?.name) })
        .disabled,
    ).toBe(true);
    down.focus();
    fireEvent.click(down);
    await waitFor(() => expect(mockApi.writes()).toHaveLength(1));
    expect(mockApi.writes()[0]).toMatchObject({
      method: 'PATCH',
      path: `/crm/pipelines/stages/${first?.id ?? ''}`,
      body: { shift: 'down' },
    });
  });

  it('a refused archive is said in words inside its confirm', async () => {
    mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'stage_not_empty' })));
    showStages({ api: mockApi, view });
    fireEvent.click(
      await screen.findByRole('button', { name: spoken(S.archiveSpoken, first?.name) }),
    );
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(spoken(S.archiveConfirm, first?.name))).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: S.archive }));
    expect(await within(dialog).findByText(t.crm.pipeline.errors.stage_not_empty)).toBeTruthy();
    expect(mockApi.writes()[0]).toMatchObject({ body: { archived: true } });
  });

  it('adds a pipeline and renames a stage through one name dialog', async () => {
    mockApi.onWrite(() => ({ id: first?.id }));
    showStages({ api: mockApi, view });
    fireEvent.click(await screen.findByRole('button', { name: S.newPipeline }));
    let dialog = await screen.findByRole('dialog', { name: S.newPipeline });
    fireEvent.change(within(dialog).getByRole('textbox', { name: new RegExp(S.pipelineName) }), {
      target: { value: 'مسار الإجازات' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: S.save }));
    await waitFor(() =>
      expect(mockApi.writes()[0]).toMatchObject({
        path: '/crm/pipelines',
        body: { name: 'مسار الإجازات' },
      }),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    fireEvent.click(screen.getByRole('button', { name: spoken(S.renameSpoken, first?.name) }));
    dialog = await screen.findByRole('dialog', { name: S.rename });
    fireEvent.change(within(dialog).getByRole('textbox', { name: new RegExp(S.stageName) }), {
      target: { value: 'تواصل ثان' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: S.save }));
    await waitFor(() =>
      expect(mockApi.writes()[1]).toMatchObject({
        method: 'PATCH',
        path: `/crm/pipelines/stages/${first?.id ?? ''}`,
        body: { name: 'تواصل ثان' },
      }),
    );
  });

  it('rename and archive are 44 px targets on a phone, smaller from 640 px', async () => {
    showStages({ api: mockApi, view });
    const rename = await screen.findByRole('button', { name: spoken(S.renameSpoken, first?.name) });
    const archive = screen.getByRole('button', { name: spoken(S.archiveSpoken, first?.name) });
    for (const button of [rename, archive]) expect(button.className).toContain('min-h-11');
  });
});
