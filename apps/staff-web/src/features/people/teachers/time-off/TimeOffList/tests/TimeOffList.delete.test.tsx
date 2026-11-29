import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { timeOffFixture } from '@ab/shared/testing';
import { locale, t } from '@ab/web-kit';
import { formatTimeOff } from '@/features/people/teachers/time-off/time-off';
import { TimeOffList } from '@/features/people/teachers/time-off/TimeOffList';

const api = vi.hoisted(() => ({ fetch: vi.fn(), send: vi.fn() }));
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  apiFetch: api.fetch,
  apiSend: api.send,
}));

const A = t.availability;
const OFF = timeOffFixture({ starts_at: '2026-10-10T06:00:00Z', ends_at: '2026-10-12T18:00:00Z' });
const SPAN = formatTimeOff(OFF.starts_at, OFF.ends_at, { cycle: '12', locale });
const DELETE_PATH = '/teachers/t1/time-off/o1';

async function askToDelete() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <TimeOffList teacherId="t1" />
    </QueryClientProvider>,
  );
  fireEvent.click(await screen.findByRole('button', { name: `${A.timeOffDelete} ${SPAN}` }));
  return screen.findByRole('dialog', { name: A.timeOffDeleteTitle.replace('{span}', SPAN) });
}

describe('TimeOffList: a delete asks first (UX-R2-25)', () => {
  beforeEach(() => {
    api.fetch.mockReset();
    api.fetch.mockResolvedValue([OFF]);
    api.send.mockReset();
  });

  it('the trash button names the span and deletes nothing on its own', async () => {
    const dialog = await askToDelete();
    expect(within(dialog).getByText(A.timeOffDeleteBody)).toBeTruthy();
    expect(api.send).not.toHaveBeenCalled();
  });

  it('cancel keeps the time off', async () => {
    const dialog = await askToDelete();
    fireEvent.click(within(dialog).getByRole('button', { name: t.common.cancel }));
    await waitFor(() => expect(dialog.isConnected).toBe(false));
    expect(api.send).not.toHaveBeenCalled();
  });

  it('confirming deletes that one entry and closes', async () => {
    api.send.mockResolvedValue(undefined);
    const dialog = await askToDelete();
    fireEvent.click(within(dialog).getByRole('button', { name: A.timeOffDeleteYes }));
    await waitFor(() => expect(api.send).toHaveBeenCalledWith('DELETE', DELETE_PATH, undefined));
    await waitFor(() => expect(dialog.isConnected).toBe(false));
  });

  it('a failed delete stays in the dialog so it can be tried again', async () => {
    api.send.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(undefined);
    const dialog = await askToDelete();
    fireEvent.click(within(dialog).getByRole('button', { name: A.timeOffDeleteYes }));
    expect(await within(dialog).findByText(t.common.error)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: A.timeOffDeleteYes }));
    await waitFor(() => expect(api.send).toHaveBeenCalledTimes(2));
  });
});

describe('TimeOffList: a failed load offers a retry', () => {
  it('shows the kit error line with «إعادة المحاولة» and reads again', async () => {
    api.fetch.mockReset();
    api.fetch.mockRejectedValueOnce(new Error('offline')).mockResolvedValue([OFF]);
    const noRetry = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={noRetry}>
        <TimeOffList teacherId="t1" />
      </QueryClientProvider>,
    );
    fireEvent.click(await screen.findByRole('button', { name: t.common.retry }));
    expect(await screen.findByText(SPAN)).toBeTruthy();
  });
});
