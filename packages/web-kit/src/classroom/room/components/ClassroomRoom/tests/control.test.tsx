import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { bySend, mockCall } from '@ab/testing/mock-call';
import { openRoom } from '@ab/web-kit/classroom/board/board-fixture';
import { fakeClient, tile } from '@ab/web-kit/classroom/room/livekit/fake-client';
import { encodeShare, SHARE_TOPIC } from '@ab/web-kit/classroom/share/share-messages';
import { ApiError } from '@ab/web-kit/lib/http/api';
import { t } from '@ab/web-kit/lib/i18n/i18n';

const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const GUEST = { identity: 'guest-1', role: 'guest' } as const;
const open = () =>
  openRoom(
    'teacher',
    fakeClient({
      tiles: [
        tile({ key: 'me', isLocal: true, role: 'teacher' }),
        tile({ key: 'guest-1', name: 'سهيلة', role: 'guest' }),
      ],
    }),
  );
const muteIt = () =>
  fireEvent.click(
    screen.getByRole('button', { name: t.classroom.mute.micOf.replace('{name}', 'سهيلة') }),
  );

describe('the people of the room hear what staff did', () => {
  afterEach(() => apiSend.mockReset());

  it('a mute, once the api accepted it', async () => {
    let accept: () => void = () => undefined;
    apiSend.mockReturnValue(new Promise<void>((resolve) => (accept = resolve)));
    const c = open();
    muteIt();
    expect(c.sendControl).not.toHaveBeenCalled();
    accept();
    await waitFor(() =>
      expect(c.sendControl).toHaveBeenCalledExactlyOnceWith({
        t: 'mute',
        to: 'guest-1',
        source: 'microphone',
      }),
    );
  });

  it('nothing when the api refused', async () => {
    apiSend.mockRejectedValue(new ApiError(403, { code: 'forbidden' }));
    const c = open();
    muteIt();
    await waitFor(() => expect(apiSend.mock.settledResults[0]?.type).toBe('rejected'));
    expect(c.sendControl).not.toHaveBeenCalled();
  });

  it('a share that staff allowed', async () => {
    apiSend.mockResolvedValue(undefined);
    const c = open();
    const bytes = encodeShare({ t: 'request', what: 'screen' });
    act(() => c.receive({ bytes, topic: SHARE_TOPIC, from: GUEST }));
    fireEvent.click(await screen.findByRole('button', { name: t.classroom.shareRequest.allow }));
    await waitFor(() =>
      expect(c.sendControl).toHaveBeenCalledExactlyOnceWith({
        t: 'share',
        to: 'guest-1',
        allow: true,
      }),
    );
  });
});
