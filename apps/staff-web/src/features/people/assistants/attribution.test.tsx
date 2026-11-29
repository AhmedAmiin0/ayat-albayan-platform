import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { BroughtByField } from './students/BroughtByField';
import { ASSISTANT, termsRowOf } from './fixtures';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const held = vi.hoisted(() => ({ list: [] as string[] }));
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({ ...(await importOriginal<object>()), apiFetch, apiSend }));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: held.list, can: (p: string) => held.list.includes(p) }),
}));

const B = t.assistants.brought;
const client = () => new QueryClient();
let broughtBy: unknown;

beforeEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
  apiSend.mockResolvedValue({ changed: 1 });
  held.list = ['assistantpay.read', 'assistantpay.write'];
  broughtBy = { assistant: null, brought_at: null };
  apiFetch.mockImplementation(async (path: string) => (path.startsWith('/assistant-pay/brought-by') ? broughtBy : [termsRowOf(ASSISTANT)]));
});

describe('BroughtByField on the student profile (R-ASST-01)', () => {
  const mount = () =>
    render(
      <QueryClientProvider client={client()}>
        <BroughtByField studentId="s1" />
      </QueryClientProvider>,
    );

  it('an unset student reads «لم يُحدد»; picking an assistant saves one student', async () => {
    mount();
    expect(await screen.findByText(B.none)).toBeTruthy();
    const save = screen.getByRole<HTMLButtonElement>('button', { name: B.save });
    expect(save.disabled).toBe(true);
    fireEvent.change(await screen.findByLabelText(B.select), { target: { value: 'a1' } });
    fireEvent.click(save);
    await vi.waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith('POST', '/assistant-pay/brought-by', { studentIds: ['s1'], assistantId: 'a1' }),
    );
  });

  it('a past «تاريخ الإحضار» is sent as the instant; clearing sends null', async () => {
    broughtBy = { assistant: { id: 'a1', name: 'الزهراء' }, brought_at: '2026-10-01T09:00:00Z' };
    mount();
    expect(await screen.findByText(/بتاريخ/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText(B.broughtAt), { target: { value: '2026-09-20' } });
    fireEvent.click(screen.getByRole('button', { name: B.save }));
    await vi.waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith('POST', '/assistant-pay/brought-by', { studentIds: ['s1'], assistantId: 'a1', broughtAt: '2026-09-20T09:00:00.000Z' }),
    );
    fireEvent.change(screen.getByLabelText(B.select), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: B.save }));
    await vi.waitFor(() => expect(apiSend).toHaveBeenLastCalledWith('POST', '/assistant-pay/brought-by', { studentIds: ['s1'], assistantId: null }));
  });

  it('read-only: shows who brought them, no controls; without assistantpay.read nothing', async () => {
    held.list = ['assistantpay.read'];
    broughtBy = { assistant: { id: 'a1', name: 'الزهراء' }, brought_at: '2026-10-01T09:00:00Z' };
    const { container } = mount();
    expect(await screen.findByText(/بتاريخ/)).toBeTruthy();
    expect(screen.queryByLabelText(B.select)).toBeNull();
    held.list = [];
    const none = render(
      <QueryClientProvider client={client()}>
        <BroughtByField studentId="s2" />
      </QueryClientProvider>,
    );
    expect(none.container.textContent).toBe('');
    expect(container).toBeTruthy();
  });
});
