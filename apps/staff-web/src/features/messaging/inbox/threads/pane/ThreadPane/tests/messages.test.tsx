import { viewerTz } from '@ab/client-core';
import { lessonWhenAt } from '@ab/shared';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';
import { FAILED, PHOTO } from './messages-fixture';
import { bubble, renderThread as renderWith } from './messages-harness';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const renderThread = () => renderWith(apiFetch);

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

describe('message log (R-MSG-05, R-MSG-03)', () => {
  it('media placeholders open the signed file; a quick reply says what it did, not what it looked like', async () => {
    renderThread();
    await screen.findByRole('log');
    const open = screen.getByRole('link', {
      name: t.inbox.openMedia.replace('{kind}', t.inbox.media.image),
    });
    expect(open.getAttribute('href')).toBe(PHOTO.media_url);
    // In the viewer's zone (no /auth/me here: the browser's), as the app's reply note reads it.
    const when = lessonWhenAt(new Date('2026-10-04T14:00:00Z'), {
      tz: viewerTz(),
      cycle: '12',
      locale: 'ar',
    });
    const confirmed = t.inbox.quickReply.confirmed.replace('{when}', when);
    expect(bubble('تمام، هنحضر').getByText(confirmed)).toBeTruthy();
    // An unlinked reply with no lesson to confirm shows no note.
    expect(bubble('تمام').queryByText('لم تتأكد أي حلقة بهذا الرد')).toBeNull();
  });

  it('a failed send: the saffron «!» named «لم تُرسل», the reason in words, retry puts it back in the queue', async () => {
    renderThread();
    await screen.findByRole('log');
    const failed = bubble('تذكير بالحلقة');
    const ticks = failed.getByRole('img', { name: t.enums.messageStatus.failed });
    expect(ticks.getAttribute('data-ticks')).toBe('failed');
    expect(ticks.getAttribute('class')).toContain('text-act');
    expect(
      failed.getByText(t.messages.errorLine.replace('{reason}', t.messages.errors['131049'])),
    ).toBeTruthy();
    apiSend.mockResolvedValue({ ...FAILED, status: 'queued' });
    fireEvent.click(failed.getByRole('button', { name: t.messages.retry }));
    await waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith('POST', `/messages/${FAILED.id}/retry`),
    );
    expect(await screen.findByText(t.messages.retryQueued)).toBeTruthy();
  });
});
