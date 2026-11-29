import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { ApiError, t } from '@ab/web-kit';
import { StorageProbeButton } from './StorageProbeButton';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const s = t.integrations.storageProbe;

function renderButton() {
  const onNote = vi.fn();
  renderWithClient(<StorageProbeButton onNote={onNote} />);
  return { onNote };
}

afterEach(() => mockApi.reset('write'));

describe('«اختبار الاتصال» (MinIO, docs/45)', () => {
  it('click → POST /settings/integrations/storage-probe, then the success note', async () => {
    mockApi.onWrite(() => ({ data: { ok: true, ms: 42 } }));
    const { onNote } = renderButton();
    expect(screen.getByText(s.hint)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: s.button }));
    await waitFor(() => expect(onNote).toHaveBeenCalledExactlyOnceWith(s.done));
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/settings/integrations/storage-probe',
      body: undefined,
    });
  });

  it.each(['storage_not_configured', 'storage_probe_failed', 'storage_public_failed'] as const)(
    '%s has its own words',
    async (code) => {
      mockApi.onWrite(() => Promise.reject(new ApiError(409, { message: code })));
      const { onNote } = renderButton();
      fireEvent.click(screen.getByRole('button', { name: s.button }));
      expect((await screen.findByRole('alert')).textContent).toContain(s.errors[code]);
      expect(onNote).not.toHaveBeenCalled();
    },
  );

  it('anything else is «try again»', async () => {
    mockApi.onWrite(() => Promise.reject(new Error('network')));
    renderButton();
    fireEvent.click(screen.getByRole('button', { name: s.button }));
    expect((await screen.findByRole('alert')).textContent).toContain(s.errors.unknown);
  });
});
