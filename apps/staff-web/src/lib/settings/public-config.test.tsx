import { currentServerNow } from '@ab/client-core';
import { PUBLIC_SETTING_DEFAULTS } from '@ab/settings';
import { screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EnterButton } from '@/features/teaching/classroom/join/JoinButton';
import { receiptProblem } from '@/features/finance/payments/attachments/ReceiptField';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { t, publicConfigQuery, usePublicConfig } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

afterEach(() => mockApi.reset('read'));

function Probe() {
  const c = usePublicConfig();
  return <p data-testid="probe">{`${c.join_opens_before_min}|${c.upload_max_mb}`}</p>;
}

describe('usePublicConfig (GET /settings/public)', () => {
  it('keeps the cache key and the 5-minute stale time the admin save invalidates', () => {
    expect(publicConfigQuery.queryKey).toEqual(['settings', 'public']);
    expect(publicConfigQuery.staleTime).toBe(300_000);
  });

  it('shows the registry defaults until the API answers, then the academy values', async () => {
    let answer: (v: unknown) => void = () => undefined;
    mockApi.onRead(() => new Promise((r) => (answer = r)));
    renderWithClient(<Probe />);
    expect(screen.getByTestId('probe').textContent).toBe(
      `${PUBLIC_SETTING_DEFAULTS.join_opens_before_min}|10`,
    );
    answer({ ...PUBLIC_SETTING_DEFAULTS, join_opens_before_min: 60, upload_max_mb: 2 });
    await waitFor(() => expect(screen.getByTestId('probe').textContent).toBe('60|2'));
    expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/settings/public' });
  });

  it('a wider join window from the settings enables «ادخل الحلقة» earlier', async () => {
    const lesson = {
      id: 'l1',
      starts_at: new Date(currentServerNow().getTime() + 40 * 60_000).toISOString(),
      ends_at: new Date(currentServerNow().getTime() + 85 * 60_000).toISOString(),
    };
    mockApi.onRead(() => ({ ...PUBLIC_SETTING_DEFAULTS, join_opens_before_min: 60 }));
    renderWithClient(<EnterButton lesson={lesson} />);
    expect(screen.getByRole('button', { name: t.classroom.enter })).toHaveProperty(
      'disabled',
      true,
    );
    expect(await screen.findByRole('link', { name: t.classroom.enter })).toBeTruthy();
  });

  it('a lower upload limit refuses a receipt the default would take', () => {
    const file = new File([new Uint8Array(3 * 1024 * 1024)], 'r.png', { type: 'image/png' });
    expect(receiptProblem(file)).toBeNull();
    expect(receiptProblem(file, 2 * 1024 * 1024)).toBe('receipt_too_large');
  });
});
