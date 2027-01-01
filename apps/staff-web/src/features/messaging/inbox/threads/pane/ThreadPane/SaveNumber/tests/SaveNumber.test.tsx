import type { SaveNumberAnswer } from '@ab/shared';
import { act, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { THREAD_LEAD_ID } from '@/features/messaging/inbox/testing/inbox-fixture';
import { uid } from '@/features/messaging/inbox/testing/uid';
import { SAVED, UNSAVED } from '@/features/messaging/inbox/testing/unsaved-fixture';
import { button, forget, mockApi, open, press, say, willSave } from './save-number-harness';

vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const W = t.inbox.saveNumber;
const ROUTE = '/threads/%2B966501234567/lead';

afterEach(forget);

describe('who sees «save the number», and on which chat', () => {
  it.each(['admin', 'sales'] as const)('%s, on a chat nobody is behind: in words', async (mode) => {
    await open(UNSAVED, { mode });
    expect((await button()).textContent).toBe(W.action);
  });

  it('never a teacher', async () => {
    await open(UNSAVED, { mode: 'teacher' });
    expect(screen.queryByRole('button')).toBeNull();
  });

  it.each([
    ['a lead', SAVED],
    ['a family', { ...UNSAVED, guardian_id: uid('g-1') }],
    ['a teacher', { ...UNSAVED, teacher_id: uid('t-1') }],
  ])('not on the chat of %s', async (_label, patch) => {
    await open(patch);
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('saving the number', () => {
  it('a double click posts once, for this chat, with no body', async () => {
    await open();
    willSave(true);
    const save = await button();
    // Both before React draws again: only a guard in the hook stops the second.
    act(() => {
      save.click();
      save.click();
    });
    await waitFor(() => expect(say).toHaveBeenLastCalledWith({ message: W.done }));
    expect(mockApi.writes()).toEqual([{ method: 'POST', path: ROUTE }]);
  });

  it('it is disabled and says it is saving until the API answers', async () => {
    let answer: (given: SaveNumberAnswer) => void = () => undefined;
    await open();
    mockApi.onWrite(() => new Promise((resolve) => (answer = resolve)));
    await press();
    const saving = await screen.findByRole<HTMLButtonElement>('button', { name: t.common.saving });
    expect(saving.disabled).toBe(true);
    await act(async () => answer({ lead_id: THREAD_LEAD_ID, created: true }));
    await waitFor(() => expect(screen.queryByRole('button')).toBeNull());
  });

  it.each([
    ['this press made the lead', true, W.done],
    ['it already was one', false, W.already],
  ])('%s: the pane says so, and the button goes', async (_label, created, message) => {
    await open();
    willSave(created);
    await press();
    await waitFor(() => expect(screen.queryByRole('button')).toBeNull());
    expect(say.mock.calls).toEqual([[null], [{ message }]]);
  });
});
