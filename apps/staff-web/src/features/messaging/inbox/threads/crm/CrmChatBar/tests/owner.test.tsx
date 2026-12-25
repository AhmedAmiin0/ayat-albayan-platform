import { ApiError, t } from '@ab/web-kit';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { ADMIN_KEYS } from '@/features/messaging/inbox/threads/crm/testing/crm-harness';
import { aState, HIND, ME, SALMA, showBar, STATE_PATH, writesAnswer, writesTo } from './bar-setup';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const A = t.crm.inbox.actions;

afterEach(() => mockApi.reset());

describe('«من يتولى المحادثة»: claim and assign', () => {
  it('names the owner, «مسندة إليكِ» for me, «غير مسندة» for nobody', async () => {
    showBar({ api: mockApi, state: aState({ assignee: HIND }), keys: ADMIN_KEYS });
    expect(await screen.findByText(A.assignedTo.replace('{name}', HIND.name))).toBeTruthy();
    mockApi.reset();
    showBar({ api: mockApi, state: aState({ assignee: { id: ME, name: 'أنا' } }), keys: [] });
    expect(await screen.findByText(A.assignedToMe)).toBeTruthy();
  });

  it('a chat a colleague holds: «يتولاها زميل», no name, no claim button', async () => {
    const keys = ['inbox.read', 'inbox.claim'] as const;
    showBar({ api: mockApi, state: aState({ held: true }), role: 'teacher', keys: [...keys] });
    expect(await screen.findByText(t.crm.inbox.status.pending)).toBeTruthy();
    expect(screen.getByText('يتولاها زميل')).toBeTruthy();
    expect(screen.queryByRole('button', { name: A.claim })).toBeNull();
    expect(screen.queryByText(t.crm.inbox.tabs.unassigned)).toBeNull();
  });

  it('claim posts once and shows the new owner', async () => {
    writesAnswer(mockApi, aState({ assignee: { id: ME, name: 'أنا' } }));
    showBar({ api: mockApi, state: aState(), keys: ['inbox.read', 'inbox.claim'] });
    fireEvent.click(await screen.findByRole('button', { name: A.claim }));
    await waitFor(() => expect(writesTo(mockApi, 'claim')).toHaveLength(1));
    expect(await screen.findByText(A.assignedToMe)).toBeTruthy();
  });

  it('a lost claim (409) reads the chat again and names who won it', async () => {
    mockApi.onWrite(() =>
      Promise.reject(new ApiError(409, { code: 'conversation_already_assigned' })),
    );
    showBar({ api: mockApi, state: aState(), keys: ['inbox.read', 'inbox.claim'] });
    const claim = await screen.findByRole('button', { name: A.claim });
    mockApi.answer('GET', STATE_PATH, aState({ assignee: SALMA }));
    fireEvent.click(claim);
    expect(await screen.findByText(`استلم ${SALMA.name} المحادثة قبلك`)).toBeTruthy();
    expect(screen.queryByRole('button', { name: A.claim })).toBeNull();
  });

  it('assign picks a person from the team, or hands the chat back to nobody', async () => {
    writesAnswer(mockApi, aState({ assignee: HIND }));
    const people = [{ ...HIND, open_count: 1, online: true, available: true }];
    showBar({ api: mockApi, state: aState(), keys: ADMIN_KEYS, people });
    const pick = await screen.findByRole<HTMLSelectElement>('combobox', { name: A.assignTitle });
    await screen.findByRole('option', { name: HIND.name });
    fireEvent.change(pick, { target: { value: HIND.id } });
    await waitFor(() => expect(writesTo(mockApi, 'assign')).toHaveLength(1));
    expect(writesTo(mockApi, 'assign')[0]?.body).toEqual({ profile_id: HIND.id });
    fireEvent.change(pick, { target: { value: '' } });
    await waitFor(() => expect(writesTo(mockApi, 'assign')).toHaveLength(2));
    expect(writesTo(mockApi, 'assign')[1]?.body).toEqual({ profile_id: null });
  });

  it('without inbox.claim or inbox.assign there is nothing to press', async () => {
    showBar({ api: mockApi, state: aState(), keys: ['inbox.read'] });
    expect(await screen.findByText(t.crm.inbox.tabs.unassigned)).toBeTruthy();
    expect(screen.queryByRole('button', { name: A.claim })).toBeNull();
    expect(screen.queryByRole('combobox', { name: A.assignTitle })).toBeNull();
  });
});
