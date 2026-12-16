import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { channelMessage, channelPage } from '@ab/web-kit/components/channel/channel.fixtures';
import { showThread } from '@ab/web-kit/components/channel/thread.testing';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const m = t.studentChannel.mediaTabs;
const AT = '2026-12-16T18:00:00.000Z';
const answer = (path: string) =>
  path.includes('/media')
    ? { groups: [], next_before: null, server_now: AT }
    : channelPage({ messages: [channelMessage({ body: 'السلام عليكم' })] });

afterEach(() => {
  mockApi.reset('read');
  mockApi.reset('write');
});

describe('the saved media from the web chat header', () => {
  it('the family opens it from the header', async () => {
    mockApi.onRead((r) => answer(r.path));
    mockApi.onWrite(() => ({}));
    showThread('portal');
    fireEvent.click(await screen.findByRole('button', { name: m.open }));
    expect(await screen.findByRole('dialog', { name: m.title })).toBeTruthy();
  });

  it('a monitor page has no saved media button', async () => {
    mockApi.onRead((r) => answer(r.path));
    showThread('admin');
    expect(await screen.findByText('السلام عليكم')).toBeTruthy();
    expect(screen.queryByRole('button', { name: m.open })).toBeNull();
  });
});
