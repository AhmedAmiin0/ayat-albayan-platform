import { aPipelinesView } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { showStages } from './stages.testing';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
afterEach(() => mockApi.reset());

// A dialog closed while its write waits, then another opened: the first answer neither closes
// nor blames the newer dialog, and a refusal is said on the page.

const S = t.crm.pipeline.stagesPage;
const E = t.crm.pipeline.errors;
const view = aPipelinesView().build();
const [first, second] = view.pipelines[0]?.stages ?? [];
const spoken = (words: string, name = '') => words.replace('{name}', `\u2068${name}\u2069`);
const later: { settle?: (answer: unknown) => void; fail?: (e: unknown) => void } = {};
const held = () => new Promise((settle, fail) => Object.assign(later, { settle, fail }));
const escape = () => fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });

async function archiveFirstThenOpenSecond() {
  showStages({ api: mockApi, view });
  mockApi.onWrite(held);
  fireEvent.click(
    await screen.findByRole('button', { name: spoken(S.archiveSpoken, first?.name) }),
  );
  fireEvent.click(
    within(await screen.findByRole('dialog')).getByRole('button', { name: S.archive }),
  );
  await waitFor(() => expect(mockApi.writes()).toHaveLength(1));
  escape();
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  fireEvent.click(screen.getByRole('button', { name: spoken(S.archiveSpoken, second?.name) }));
  return screen.findByRole('dialog');
}

async function renameFirstThenOpenNew() {
  showStages({ api: mockApi, view });
  mockApi.onWrite(held);
  fireEvent.click(await screen.findByRole('button', { name: spoken(S.renameSpoken, first?.name) }));
  const dialog = await screen.findByRole('dialog', { name: S.rename });
  fireEvent.change(within(dialog).getByRole('textbox', { name: new RegExp(S.stageName) }), {
    target: { value: 'اسم آخر' },
  });
  fireEvent.click(within(dialog).getByRole('button', { name: S.save }));
  await waitFor(() => expect(mockApi.writes()).toHaveLength(1));
  escape();
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  fireEvent.click(screen.getByRole('button', { name: S.newPipeline }));
  return screen.findByRole('dialog', { name: S.newPipeline });
}

describe('a late answer on the stages page', () => {
  it('an archive done late closes no other archive dialog', async () => {
    const dialog = await archiveFirstThenOpenSecond();
    await act(async () => later.settle?.({ id: first?.id }));
    expect(dialog.isConnected).toBe(true);
  });

  it('an archive refused late is said on the page, never in the other dialog', async () => {
    const dialog = await archiveFirstThenOpenSecond();
    await act(async () => later.fail?.(new ApiError(409, { code: 'stage_not_empty' })));
    expect(await screen.findByText(E.stage_not_empty)).toBeTruthy();
    expect(within(dialog).queryByText(E.stage_not_empty)).toBeNull();
  });

  it('a rename done late closes no newer name dialog', async () => {
    const dialog = await renameFirstThenOpenNew();
    await act(async () => later.settle?.({ id: first?.id }));
    expect(dialog.isConnected).toBe(true);
  });

  it('a rename refused late is said on the page', async () => {
    const dialog = await renameFirstThenOpenNew();
    await act(async () => later.fail?.(new ApiError(409, { code: 'name_taken' })));
    expect(await screen.findByText(E.name_taken)).toBeTruthy();
    expect(within(dialog).queryByText(E.name_taken)).toBeNull();
  });

  it('a row gone meanwhile (404) says so, not the connection sentence', async () => {
    showStages({ api: mockApi, view });
    mockApi.onWrite(() => Promise.reject(new ApiError(404, { code: 'stage_not_found' })));
    fireEvent.click(await screen.findByRole('button', { name: spoken(S.downSpoken, first?.name) }));
    expect(await screen.findByText(S.gone)).toBeTruthy();
  });
});
