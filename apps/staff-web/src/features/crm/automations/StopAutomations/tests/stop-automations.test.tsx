import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StopAutomations } from '@/features/crm/automations/StopAutomations';
import { renderAutomations } from '@/features/crm/automations/testing/automations-harness';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

afterEach(() => mockApi.reset());

const CONTACT = 'a7000000-0000-4000-8000-000000000002';
const w = t.crm.automations;

describe('«أوقف الأتمتة لهذا العميل» in the chat panel', () => {
  it('shows with an open run and ends it', async () => {
    mockApi.answer('GET', `/crm/automations/contacts/${CONTACT}`, { open: true });
    mockApi.answer('POST', `/crm/automations/contacts/${CONTACT}/stop`, { ended: 1 });
    renderAutomations(<StopAutomations contactId={CONTACT} />);
    fireEvent.click(await screen.findByRole('button', { name: w.stopForContact }));
    expect(await screen.findByText(w.confirmStop)).toBeTruthy();
    expect(mockApi.requests().filter((r) => r.method === 'POST')).toEqual([]);
    fireEvent.click(
      screen.getAllByRole('button', { name: w.stopForContact }).at(-1) as HTMLElement,
    );
    expect(await screen.findByText(w.stoppedForContact)).toBeTruthy();
  });

  it('is hidden without an open run', async () => {
    mockApi.answer('GET', `/crm/automations/contacts/${CONTACT}`, { open: false });
    renderAutomations(<StopAutomations contactId={CONTACT} />);
    await vi.waitFor(() => expect(mockApi.requests()).toHaveLength(1));
    expect(screen.queryByRole('button', { name: w.stopForContact })).toBeNull();
  });

  it('asks nothing with the section off or without inbox.send', () => {
    renderAutomations(<StopAutomations contactId={CONTACT} />, { on: false });
    renderAutomations(<StopAutomations contactId={CONTACT} />, { keys: ['inbox.read'] });
    expect(mockApi.requests()).toEqual([]);
  });
});
