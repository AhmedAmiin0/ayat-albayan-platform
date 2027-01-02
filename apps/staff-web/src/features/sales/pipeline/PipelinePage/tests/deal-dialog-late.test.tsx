import { aDealBoard } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { answerDealBoard, DEAL_KEYS } from '@/features/sales/pipeline/testing/deal-api';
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

// A deal dialog closed while its save waits, then opened again: the first answer must neither
// close nor blame the new dialog, and it is said in the toast.

const D = t.crm.pipeline.deals;
const CONTACT = { id: 'd4000000-0000-4000-8000-000000000001', name: 'عميل أول', phone: null };
const later: { settle?: (answer: unknown) => void; fail?: (e: unknown) => void } = {};

async function saveThenReopen() {
  answerDealBoard(mockApi, aDealBoard().build());
  mockApi.answer('GET', '/crm/pipeline/contacts', { items: [CONTACT] });
  renderPipeline({ keys: [...DEAL_KEYS], source: 'custom' });
  fireEvent.click(await screen.findByRole('button', { name: D.new }));
  const first = await screen.findByRole('dialog', { name: D.new });
  fireEvent.click(await within(first).findByRole('radio', { name: CONTACT.name }));
  fireEvent.change(within(first).getByRole('textbox', { name: new RegExp(D.title) }), {
    target: { value: 'باقة الأخوين' },
  });
  mockApi.onWrite(() => new Promise((settle, fail) => Object.assign(later, { settle, fail })));
  fireEvent.click(within(first).getByRole('button', { name: D.save }));
  await waitFor(() => expect(mockApi.writes()).toHaveLength(1));
  fireEvent.click(within(first).getByRole('button', { name: t.common.close }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  fireEvent.click(screen.getByRole('button', { name: D.new }));
  return screen.findByRole('dialog', { name: D.new });
}

describe('a late answer of a closed deal dialog', () => {
  it('a saved deal closes no newer dialog and is said', async () => {
    const dialog = await saveThenReopen();
    await act(async () =>
      later.settle?.({ deal_id: CONTACT.id, stage_id: CONTACT.id, moved: false }),
    );
    expect((await screen.findByRole('status')).textContent).toContain('باقة الأخوين');
    expect(dialog.isConnected).toBe(true);
  });

  it.each([
    [new TypeError('Failed to fetch'), D.failed],
    [new ApiError(404, { code: 'not_found' }), D.contactGone],
  ])('a refusal is said in the toast and never under the newer dialog (%s)', async (e, words) => {
    const dialog = await saveThenReopen();
    await act(async () => later.fail?.(e));
    expect((await screen.findByRole('status')).textContent).toContain(words);
    expect(within(dialog).queryByText(words)).toBeNull();
    expect(dialog.isConnected).toBe(true);
  });
});
