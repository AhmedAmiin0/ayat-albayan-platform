import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { numberView } from '@/features/messaging/numbers/numbers.fixture';
import { numbersQuery } from '@/features/messaging/numbers/numbers-api';
import { renderPanel } from '@/features/messaging/numbers/testing/numbers-test-kit';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
const can = vi.hoisted(() => ({ manage: true }));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({
    permissions: [],
    can: (p: string) => p !== 'numbers.manage' || can.manage,
  }),
}));

// docs/23c decision 9: range 0-999, saved through the number PATCH.

const r = t.numbers.fallbackRank;
const card = async () => within(await screen.findByRole('article', { name: 'Notifications line' }));

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
  can.manage = true;
});

describe('«ترتيب البديل»', () => {
  it('refuses a value outside 0–999 in words and sends nothing', async () => {
    const { onSaved } = renderPanel(apiFetch);
    const c = await card();
    const input = c.getByRole('spinbutton', { name: r.label });
    expect((input as HTMLInputElement).value).toBe('100');
    fireEvent.change(input, { target: { value: '1000' } });
    // Not on every keystroke: only once the field is left (or submitted).
    expect(input.getAttribute('aria-invalid')).toBeNull();
    expect(c.queryByRole('alert')).toBeNull();
    fireEvent.blur(input);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(c.getByRole('alert').textContent).toContain(r.invalid);
    fireEvent.click(c.getByRole('button', { name: r.save }));
    expect(apiSend).not.toHaveBeenCalled();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it('a valid value PATCHes fallback_rank only, then the toast', async () => {
    const { onSaved } = renderPanel(apiFetch);
    const c = await card();
    expect(c.queryByRole('button', { name: r.save })).toBeNull();
    apiSend.mockResolvedValue(numberView({ fallback_rank: 7 }));
    fireEvent.change(c.getByRole('spinbutton', { name: r.label }), { target: { value: '7' } });
    fireEvent.click(c.getByRole('button', { name: r.save }));
    await waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith('PATCH', '/admin/numbers/num-1', { fallback_rank: 7 }),
    );
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(r.saved));
  });

  it('a submit with a bad value says so without a blur', async () => {
    renderPanel(apiFetch);
    const c = await card();
    fireEvent.change(c.getByRole('spinbutton', { name: r.label }), { target: { value: '' } });
    expect(c.queryByRole('alert')).toBeNull();
    fireEvent.click(c.getByRole('button', { name: r.save }));
    expect(c.getByRole('alert').textContent).toContain(r.invalid);
    expect(apiSend).not.toHaveBeenCalled();
  });

  it('a refetched rank resets the input (no stale value)', async () => {
    const { client } = renderPanel(apiFetch);
    const c = await card();
    act(() => {
      client.setQueryData(numbersQuery.queryKey, [numberView({ fallback_rank: 42 })]);
    });
    await waitFor(() =>
      expect(c.getByRole<HTMLInputElement>('spinbutton', { name: r.label }).value).toBe('42'),
    );
  });

  it('without numbers.manage the rank is text', async () => {
    can.manage = false;
    renderPanel(apiFetch);
    const c = await card();
    expect(c.queryByRole('spinbutton')).toBeNull();
    expect(c.getByText(r.value.replace('{{rank}}', '100'))).toBeTruthy();
  });
});
