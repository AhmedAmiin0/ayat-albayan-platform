import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { answerPatch, seedEntries } from '@/test/entries-fixture';
import { SETTINGS } from '@/test/settings-fixture';
import {
  confirmKind,
  useValuesController,
} from '@/features/platform/settings/values/hooks/use-values-controller/use-values-controller';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const apiSend = vi.hoisted(() => vi.fn());
const apiFetch = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

function setup(canWrite = true) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  seedEntries(client);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(
    () =>
      useValuesController({
        settings: SETTINGS,
        meta: {},
        canWrite,
        entries: [],
        describe: vi.fn(),
      }),
    { wrapper },
  );
}

const patch = (key: string, body: object) => ['PATCH', `/config/entries/${key}`, body] as const;

afterEach(() => {
  apiSend.mockReset();
  apiFetch.mockReset();
});

describe('useValuesController', () => {
  it('asks first: typed sends the typed text as confirmText; cancel puts a plain switch back', async () => {
    expect(confirmKind('activity_retention_days', 30)).toBe('typed');
    expect(confirmKind('recording_retention_days', null)).toBeUndefined();
    expect(confirmKind('fx_fresh_hours', 6)).toBeUndefined();
    const { result } = setup();
    act(() =>
      result.current.api.apply('teachers_always_available', { teachersAlwaysAvailable: false }),
    );
    expect(result.current.pending).toMatchObject({
      key: 'teachers_always_available',
      kind: 'plain',
    });
    act(() => result.current.cancel());
    expect(result.current.api.drafts.dirty('teachers_always_available')).toBe(false);
    apiSend.mockImplementation(answerPatch);
    act(() => result.current.api.apply('activity_retention_days', { activityRetentionDays: '30' }));
    expect(result.current.pending?.kind).toBe('typed');
    act(() => result.current.confirm('30'));
    await waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith(
        ...patch('activity_retention_days', { value: 30, expectedVersion: 1, confirmText: '30' }),
      ),
    );
  });

  it('undo re-saves the previous value with the version the save answered', async () => {
    apiSend.mockImplementation(answerPatch);
    const { result } = setup();
    act(() => result.current.api.apply('fx_fresh_hours', { fxFreshHours: '6' }));
    await waitFor(() => expect(result.current.note).not.toBeNull());
    const note = result.current.note;
    if (note) act(() => result.current.undo(note));
    await waitFor(() =>
      expect(apiSend).toHaveBeenLastCalledWith(
        ...patch('fx_fresh_hours', { value: 24, expectedVersion: 2 }),
      ),
    );
  });

  it('without the entries in the cache, the save reads them first (a failed read fails the save)', async () => {
    apiFetch.mockRejectedValue(new Error('down'));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(
      () =>
        useValuesController({
          settings: SETTINGS,
          meta: {},
          canWrite: true,
          entries: [],
          describe: vi.fn(),
        }),
      {
        wrapper,
      },
    );
    act(() => result.current.api.apply('fx_fresh_hours', { fxFreshHours: '6' }));
    await waitFor(() => expect(result.current.api.status('fx_fresh_hours').state).toBe('failed'));
    expect(apiFetch).toHaveBeenCalledWith('/config/entries');
    expect(apiSend).not.toHaveBeenCalled();
  });
});
