import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { timeOffFixture } from '@ab/shared/testing';
import { locale, t } from '@ab/web-kit';
import { formatTimeOff } from '@/features/people/teachers/time-off/time-off';
import { TimeOffList } from '@/features/people/teachers/time-off/TimeOffList';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const A = t.availability;
const OFF = timeOffFixture({ starts_at: '2026-10-10T06:00:00Z', ends_at: '2026-10-12T18:00:00Z' });
const SPAN = formatTimeOff(OFF.starts_at, OFF.ends_at, { cycle: '12', locale });
const DELETE_PATH = '/teachers/t1/time-off/o1';

/** The first request of this kind fails offline; later ones answer `then`. */
function failFirst(kind: 'read' | 'write', then: unknown) {
  let failed = false;
  const answer = () => {
    if (failed) return then;
    failed = true;
    throw new Error('offline');
  };
  const handOver = { read: mockApi.onRead, write: mockApi.onWrite };
  handOver[kind](answer);
}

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
    mockApi.reset();
    mockApi.onRead(() => [OFF]);
  });

  it('the trash button names the span and deletes nothing on its own', async () => {
    const dialog = await askToDelete();
    expect(within(dialog).getByText(A.timeOffDeleteBody)).toBeTruthy();
    expect(mockApi.writes()).toEqual([]);
  });

  it('cancel keeps the time off', async () => {
    const dialog = await askToDelete();
    fireEvent.click(within(dialog).getByRole('button', { name: t.common.cancel }));
    await waitFor(() => expect(dialog.isConnected).toBe(false));
    expect(mockApi.writes()).toEqual([]);
  });

  it('confirming deletes that one entry and closes', async () => {
    const dialog = await askToDelete();
    fireEvent.click(within(dialog).getByRole('button', { name: A.timeOffDeleteYes }));
    await waitFor(() => expect(mockApi.writes()).toEqual([{ method: 'DELETE', path: DELETE_PATH }]));
    await waitFor(() => expect(dialog.isConnected).toBe(false));
  });

  it('a failed delete stays in the dialog so it can be tried again', async () => {
    failFirst('write', [OFF]);
    const dialog = await askToDelete();
    fireEvent.click(within(dialog).getByRole('button', { name: A.timeOffDeleteYes }));
    expect(await within(dialog).findByText(t.common.error)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: A.timeOffDeleteYes }));
    await waitFor(() => expect(mockApi.writes()).toHaveLength(2));
  });
});

describe('TimeOffList: a failed load offers a retry', () => {
  it('shows the kit error line with «إعادة المحاولة» and reads again', async () => {
    mockApi.reset();
    failFirst('read', [OFF]);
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
